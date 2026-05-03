// backend/src/modules/jobs/jobs.service.ts
import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { JobStateMachine } from './job-state-machine';
import { CreateJobDto } from './dto/create-job.dto';
import { JobStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class JobsService {
  private readonly PLATFORM_FEE_PERCENT = 0.15; // 15%

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateJobDto) {
    // Verify trip and request exist
    const [trip, request] = await Promise.all([
      this.prisma.trip.findUnique({ where: { id: dto.tripId } }),
      this.prisma.request.findUnique({ where: { id: dto.requestId } }),
    ]);

    if (!trip) throw new NotFoundException('Trip not found');
    if (!request) throw new NotFoundException('Request not found');

    // Only traveler can create job
    if (trip.travelerId !== userId) {
      throw new ForbiddenException('Only the traveler can accept this request');
    }

    // Calculate fees
    const platformFee = Math.round(dto.agreedPrice * this.PLATFORM_FEE_PERCENT * 100) / 100;
    const travelerPayout = Math.round((dto.agreedPrice - platformFee) * 100) / 100;

    const job = await this.prisma.job.create({
      data: {
        tripId: dto.tripId,
        requestId: dto.requestId,
        travelerId: trip.travelerId,
        senderId: request.senderId,
        agreedPrice: dto.agreedPrice,
        platformFee,
        travelerPayout,
        currency: trip.currency,
        status: JobStatus.PENDING,
      },
      include: {
        trip: true,
        request: true,
        traveler: { select: { id: true, fullName: true, email: true, rating: true } },
        sender: { select: { id: true, fullName: true, email: true, rating: true } },
      },
    });

    // Send notification to sender about new job offer
    await this.notificationsService.notifyJobCreated(job);

    return job;
  }

  async findUserJobs(userId: string) {
    return this.prisma.job.findMany({
      where: {
        OR: [{ travelerId: userId }, { senderId: userId }],
      },
      include: {
        trip: true,
        request: true,
        traveler: { select: { id: true, fullName: true, avatarUrl: true, rating: true } },
        sender: { select: { id: true, fullName: true, avatarUrl: true, rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        trip: true,
        request: true,
        traveler: { select: { id: true, fullName: true, email: true, avatarUrl: true, rating: true } },
        sender: { select: { id: true, fullName: true, email: true, avatarUrl: true, rating: true } },
      },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  async transition(jobId: string, userId: string, action: string, data?: { photo?: string; reason?: string }) {
    const job = await this.findOne(jobId);

    // Verify user is participant
    if (job.travelerId !== userId && job.senderId !== userId) {
      throw new ForbiddenException('Only job participants can perform actions');
    }

    // Verify correct user for action
    this.verifyActionPermission(job, userId, action);

    // Calculate new status using state machine
    const newStatus = JobStateMachine.transition(job.status, action);

    // Prepare update data
    const updateData: any = { status: newStatus };

    // Handle action-specific logic
    if (action === 'pickup' && data?.photo) {
      updateData.pickupPhoto = data.photo;
      updateData.pickupConfirmedAt = new Date();
    } else if (action === 'deliver' && data?.photo) {
      updateData.deliveryPhoto = data.photo;
      updateData.deliveryConfirmedAt = new Date();
      updateData.autoCompleteAt = JobStateMachine.autoCompleteAt(new Date());
    } else if (action === 'dispute' && data?.reason) {
      updateData.disputeReason = data.reason;
    }

    // For acceptance, use transaction to prevent race conditions
    if (action === 'accept') {
      return this.handleJobAcceptance(jobId, updateData);
    }

    // Update job status
    const updatedJob = await this.prisma.job.update({
      where: { id: jobId },
      data: updateData,
      include: {
        trip: true,
        request: true,
        traveler: { select: { id: true, fullName: true, email: true, rating: true } },
        sender: { select: { id: true, fullName: true, email: true, rating: true } },
      },
    });

    // Send notifications based on action
    await this.sendNotificationForAction(updatedJob, action, data);

    return updatedJob;
  }

  private async handleJobAcceptance(jobId: string, updateData: any) {
    return this.prisma.$transaction(async (tx) => {
      // Check if request already has an accepted job
      const job = await tx.job.findUnique({
        where: { id: jobId },
        include: { request: true },
      });

      const existingAcceptedJob = await tx.job.findFirst({
        where: {
          requestId: job.requestId,
          status: JobStatus.ACCEPTED,
          id: { not: jobId },
        },
      });

      if (existingAcceptedJob) {
        throw new BadRequestException('This request already has an accepted job');
      }

      // Update this job to ACCEPTED
      const updatedJob = await tx.job.update({
        where: { id: jobId },
        data: updateData,
        include: {
          trip: true,
          request: true,
          traveler: { select: { id: true, fullName: true, email: true, rating: true } },
          sender: { select: { id: true, fullName: true, email: true, rating: true } },
        },
      });

      // Auto-reject all other PENDING jobs for same request
      const otherPendingJobs = await tx.job.findMany({
        where: {
          requestId: job.requestId,
          status: JobStatus.PENDING,
          id: { not: jobId },
        },
        include: {
          trip: true,
          request: true,
          traveler: { select: { id: true, fullName: true, email: true, rating: true } },
          sender: { select: { id: true, fullName: true, email: true, rating: true } },
        },
      });

      // Update other jobs to CANCELLED
      if (otherPendingJobs.length > 0) {
        await tx.job.updateMany({
          where: {
            requestId: job.requestId,
            status: JobStatus.PENDING,
            id: { not: jobId },
          },
          data: { status: JobStatus.CANCELLED },
        });

        // Send rejection notifications to other travelers (async, outside transaction)
        setImmediate(() => {
          otherPendingJobs.forEach(async (rejectedJob) => {
            try {
              await this.notificationsService.notifyJobRejected(
                { ...rejectedJob, status: JobStatus.CANCELLED },
                'Another traveler was selected for this request',
              );
            } catch (error) {
              console.error('Failed to send rejection notification:', error);
            }
          });
        });
      }

      return updatedJob;
    }).then(async (result) => {
      // Send acceptance notification outside transaction
      await this.notificationsService.notifyJobAccepted(result);
      return result;
    });
  }

  private async sendNotificationForAction(job: any, action: string, data?: { photo?: string; reason?: string }) {
    try {
      switch (action) {
        case 'pay':
          await this.notificationsService.notifyPaymentReceived(job);
          break;
        case 'pickup':
          await this.notificationsService.notifyItemPickedUp(job);
          break;
        case 'transit':
          await this.notificationsService.notifyInTransit(job);
          break;
        case 'deliver':
          await this.notificationsService.notifyItemDelivered(job);
          break;
        case 'complete':
          await this.notificationsService.notifyJobCompleted(job);
          break;
        case 'dispute':
          if (data?.reason) {
            const initiatorId = job.travelerId; // Determine who initiated
            await this.notificationsService.notifyDispute(job, initiatorId, data.reason);
          }
          break;
      }
    } catch (error) {
      // Log error but don't fail the transition
      console.error('Failed to send notification:', error);
    }
  }

  async rejectJob(jobId: string, userId: string, reason?: string) {
    const job = await this.findOne(jobId);

    // Only sender can reject a job offer
    if (job.senderId !== userId) {
      throw new ForbiddenException('Only the sender can reject a job offer');
    }

    // Can only reject PENDING jobs
    if (job.status !== JobStatus.PENDING) {
      throw new BadRequestException('Can only reject pending job offers');
    }

    // Update job to CANCELLED
    const updatedJob = await this.prisma.job.update({
      where: { id: jobId },
      data: { status: JobStatus.CANCELLED },
      include: {
        trip: true,
        request: true,
        traveler: { select: { id: true, fullName: true, email: true, rating: true } },
        sender: { select: { id: true, fullName: true, email: true, rating: true } },
      },
    });

    // Send rejection notification
    await this.notificationsService.notifyJobRejected(updatedJob, reason);

    return updatedJob;
  }

  private verifyActionPermission(job: any, userId: string, action: string) {
    const isTraveler = job.travelerId === userId;
    const isSender = job.senderId === userId;

    switch (action) {
      case 'accept':
        if (!isSender) throw new ForbiddenException('Only sender can accept this job');
        break;
      case 'pickup':
      case 'transit':
      case 'deliver':
        if (!isTraveler) throw new ForbiddenException('Only traveler can perform this action');
        break;
      case 'pay':
      case 'complete':
        if (!isSender) throw new ForbiddenException('Only sender can perform this action');
        break;
      case 'dispute':
      case 'cancel':
        // Both can dispute or cancel
        break;
      default:
        throw new BadRequestException('Unknown action');
    }
  }
}
