import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { Job, JobStatus } from '@prisma/client';
import { IJobRepository } from '../interfaces/job-repository.interface';

const JOB_INCLUDE = {
  trip: true,
  request: true,
  traveler: { select: { id: true, fullName: true, email: true, avatarUrl: true, rating: true } },
  sender: { select: { id: true, fullName: true, email: true, avatarUrl: true, rating: true } },
};

@Injectable()
export class JobRepository implements IJobRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    tripId: string;
    requestId: string;
    travelerId: string;
    senderId: string;
    agreedPrice: number;
    platformFee: number;
    travelerPayout: number;
    currency: string;
  }): Promise<Job & { trip: any; request: any; traveler: any; sender: any }> {
    return this.prisma.job.create({
      data: {
        tripId: data.tripId,
        requestId: data.requestId,
        travelerId: data.travelerId,
        senderId: data.senderId,
        agreedPrice: data.agreedPrice,
        platformFee: data.platformFee,
        travelerPayout: data.travelerPayout,
        currency: data.currency,
        status: JobStatus.PENDING,
      },
      include: JOB_INCLUDE,
    });
  }

  async findByUser(userId: string): Promise<(Job & { trip: any; request: any; traveler: any; sender: any })[]> {
    return this.prisma.job.findMany({
      where: {
        OR: [{ travelerId: userId }, { senderId: userId }],
      },
      include: JOB_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string): Promise<Job & { trip: any; request: any; traveler: any; sender: any }> {
    return this.prisma.job.findUnique({
      where: { id },
      include: JOB_INCLUDE,
    });
  }

  async updateStatus(id: string, data: any): Promise<Job & { trip: any; request: any; traveler: any; sender: any }> {
    return this.prisma.job.update({
      where: { id },
      data,
      include: JOB_INCLUDE,
    });
  }

  async findOtherPendingJobs(
    requestId: string,
    excludeJobId: string,
  ): Promise<(Job & { trip: any; request: any; traveler: any; sender: any })[]> {
    return this.prisma.job.findMany({
      where: {
        requestId,
        status: JobStatus.PENDING,
        id: { not: excludeJobId },
      },
      include: JOB_INCLUDE,
    });
  }

  async findAcceptedJob(requestId: string, excludeJobId: string): Promise<Job | null> {
    return this.prisma.job.findFirst({
      where: {
        requestId,
        status: JobStatus.ACCEPTED,
        id: { not: excludeJobId },
      },
    });
  }

  async cancelJobs(jobIds: string[]): Promise<void> {
    await this.prisma.job.updateMany({
      where: { id: { in: jobIds } },
      data: { status: JobStatus.CANCELLED },
    });
  }

  async exists(id: string): Promise<boolean> {
    const job = await this.prisma.job.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!job;
  }
}
