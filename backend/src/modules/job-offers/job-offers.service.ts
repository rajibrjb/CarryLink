import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateJobOfferDto, RespondJobOfferDto } from '@carryspace/shared';
import { IJobOfferRepository } from './interfaces/job-offer-repository.interface';
import { JobOfferStatus, JobOfferInitiatorType, TripStatus, RequestStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { JobsService } from '../jobs/jobs.service';

@Injectable()
export class JobOffersService {
  constructor(
    @Inject('IJobOfferRepository')
    private readonly jobOfferRepository: IJobOfferRepository,
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly jobsService: JobsService,
  ) {}

  /**
   * Create a new job offer
   */
  async create(userId: string, dto: CreateJobOfferDto) {
    // Verify trip and request exist
    const [trip, request] = await Promise.all([
      this.prisma.trip.findUnique({ where: { id: dto.tripId } }),
      this.prisma.request.findUnique({ where: { id: dto.requestId } }),
    ]);

    if (!trip) throw new NotFoundException('Trip not found');
    if (!request) throw new NotFoundException('Request not found');

    // Determine initiator type and recipient
    let initiatorType: JobOfferInitiatorType;
    let recipientId: string;

    if (trip.travelerId === userId) {
      // Traveler is offering to deliver the request
      initiatorType = JobOfferInitiatorType.TRAVELER;
      recipientId = request.senderId;

      // Validate: cannot offer on own request
      if (request.senderId === userId) {
        throw new BadRequestException('Cannot offer on your own request');
      }
    } else if (request.senderId === userId) {
      // Sender is offering their request to the trip
      initiatorType = JobOfferInitiatorType.SENDER;
      recipientId = trip.travelerId;

      // Validate: cannot offer on own trip
      if (trip.travelerId === userId) {
        throw new BadRequestException('Cannot offer on your own trip');
      }
    } else {
      throw new ForbiddenException(
        'You must be the trip traveler or request sender to create an offer'
      );
    }

    // Check for duplicate pending offer
    const duplicate = await this.jobOfferRepository.findDuplicate(dto.tripId, dto.requestId);
    if (duplicate) {
      throw new BadRequestException('A pending offer already exists for this trip-request pair');
    }

    // Validate trip status
    if (trip.status !== TripStatus.ACTIVE) {
      throw new BadRequestException('Trip is not active');
    }

    // Validate trip capacity
    if (trip.remainingKg < request.weightKg) {
      throw new BadRequestException('Trip does not have enough remaining capacity');
    }

    // Validate route match
    const originMatch =
      trip.originCity.toLowerCase() === request.pickupCity.toLowerCase() &&
      trip.originCountry.toLowerCase() === request.pickupCountry.toLowerCase();
    const destMatch =
      trip.destCity.toLowerCase() === request.dropoffCity.toLowerCase() &&
      trip.destCountry.toLowerCase() === request.dropoffCountry.toLowerCase();

    if (!originMatch || !destMatch) {
      throw new BadRequestException('Route does not match between trip and request');
    }

    // Validate dates: trip departure must be before or equal to request neededBy
    if (trip.departureDate > request.neededBy) {
      throw new BadRequestException('Trip departure date is after request needed-by date');
    }

    // Validate proposed price
    if (dto.proposedPrice <= 0) {
      throw new BadRequestException('Proposed price must be greater than 0');
    }

    // Calculate expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create the offer
    const offer = await this.jobOfferRepository.create({
      tripId: dto.tripId,
      requestId: dto.requestId,
      initiatorId: userId,
      recipientId,
      initiatorType,
      proposedPrice: dto.proposedPrice,
      currency: trip.currency,
      message: dto.message,
      expiresAt,
    });

    // Notify the recipient
    await this.notificationsService.notifyJobOfferCreated(offer);

    return offer;
  }

  /**
   * Accept a job offer - creates Job and auto-rejects other pending offers
   */
  async accept(offerId: string, userId: string, dto: RespondJobOfferDto) {
    const offer = await this.findOne(offerId);

    // Verify user is the recipient
    if (offer.recipientId !== userId) {
      throw new ForbiddenException('Only the offer recipient can accept');
    }

    // Verify status is PENDING
    if (offer.status !== JobOfferStatus.PENDING) {
      throw new BadRequestException(`Cannot accept an offer with status: ${offer.status}`);
    }

    // Verify not expired
    if (new Date() > offer.expiresAt) {
      throw new BadRequestException('This offer has expired');
    }

    // Transaction: accept offer, create job, reject other offers
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Update offer status to ACCEPTED
      const updatedOffer = await tx.jobOffer.update({
        where: { id: offerId },
        data: {
          status: JobOfferStatus.ACCEPTED,
          respondedAt: new Date(),
        },
        include: {
          trip: true,
          request: true,
          initiator: true,
          recipient: true,
        },
      });

      // 2. Create Job
      const job = await tx.job.create({
        data: {
          tripId: updatedOffer.tripId,
          requestId: updatedOffer.requestId,
          travelerId: updatedOffer.trip.travelerId,
          senderId: updatedOffer.request.senderId,
          agreedPrice: updatedOffer.proposedPrice,
          platformFee: Math.round(updatedOffer.proposedPrice * 0.15 * 100) / 100,
          travelerPayout: Math.round((updatedOffer.proposedPrice * 0.85) * 100) / 100,
          currency: updatedOffer.currency,
          status: 'PENDING',
        },
        include: {
          trip: true,
          request: true,
          traveler: { select: { id: true, fullName: true, email: true } },
          sender: { select: { id: true, fullName: true, email: true } },
        },
      });

      // 3. Link job to offer
      await tx.jobOffer.update({
        where: { id: offerId },
        data: { jobId: job.id },
      });

      // 4. Auto-reject other pending offers for the same request
      const otherOffers = await tx.jobOffer.findMany({
        where: {
          requestId: updatedOffer.requestId,
          status: JobOfferStatus.PENDING,
          id: { not: offerId },
        },
      });

      if (otherOffers.length > 0) {
        await tx.jobOffer.updateMany(
          {
            where: { id: { in: otherOffers.map((o) => o.id) } },
            data: {
              status: JobOfferStatus.REJECTED,
              respondedAt: new Date(),
            },
          } as any
        );
      }

      return { updatedOffer, job, rejectedOffers: otherOffers };
    });

    // Notify initiator of acceptance
    await this.notificationsService.notifyJobOfferAccepted(result.updatedOffer);

    // Notify other initiators of auto-rejection
    for (const rejectedOffer of result.rejectedOffers) {
      const fullRejectedOffer = await this.jobOfferRepository.findById(rejectedOffer.id);
      await this.notificationsService.notifyJobOfferAutoRejected(fullRejectedOffer);
    }

    return result.job;
  }

  /**
   * Reject a job offer
   */
  async reject(offerId: string, userId: string, dto: RespondJobOfferDto) {
    const offer = await this.findOne(offerId);

    // Verify user is the recipient
    if (offer.recipientId !== userId) {
      throw new ForbiddenException('Only the offer recipient can reject');
    }

    // Verify status is PENDING
    if (offer.status !== JobOfferStatus.PENDING) {
      throw new BadRequestException(`Cannot reject an offer with status: ${offer.status}`);
    }

    const updatedOffer = await this.jobOfferRepository.update(offerId, {
      status: JobOfferStatus.REJECTED,
      respondedAt: new Date(),
    });

    // Notify initiator
    await this.notificationsService.notifyJobOfferRejected(updatedOffer, dto.message);

    return updatedOffer;
  }

  /**
   * Withdraw a job offer
   */
  async withdraw(offerId: string, userId: string) {
    const offer = await this.findOne(offerId);

    // Verify user is the initiator
    if (offer.initiatorId !== userId) {
      throw new ForbiddenException('Only the offer initiator can withdraw');
    }

    // Verify status is PENDING
    if (offer.status !== JobOfferStatus.PENDING) {
      throw new BadRequestException(`Cannot withdraw an offer with status: ${offer.status}`);
    }

    const updatedOffer = await this.jobOfferRepository.update(offerId, {
      status: JobOfferStatus.WITHDRAWN,
    });

    // Notify recipient
    await this.notificationsService.notifyJobOfferWithdrawn(updatedOffer);

    return updatedOffer;
  }

  /**
   * Get a single job offer
   */
  async findOne(id: string) {
    const offer = await this.jobOfferRepository.findById(id);

    if (!offer) {
      throw new NotFoundException('Job offer not found');
    }

    return offer;
  }

  /**
   * Get offers received by user (as recipient)
   */
  async findReceived(userId: string) {
    return this.jobOfferRepository.findByUserId(userId, 'received');
  }

  /**
   * Get offers sent by user (as initiator)
   */
  async findSent(userId: string) {
    return this.jobOfferRepository.findByUserId(userId, 'sent');
  }

  /**
   * Get offers for a specific request
   */
  async findByRequestId(requestId: string) {
    return this.jobOfferRepository.findByRequestId(requestId);
  }

  /**
   * Get offers for a specific trip
   */
  async findByTripId(tripId: string) {
    return this.jobOfferRepository.findByTripId(tripId);
  }

  /**
   * Auto-expire old pending offers (called by cron)
   */
  async expireOldOffers() {
    const expiredOffers = await this.jobOfferRepository.findExpired();

    if (expiredOffers.length === 0) {
      return { expired: 0 };
    }

    // Update all expired offers
    const expiredIds = expiredOffers.map((o) => o.id);
    await this.prisma.jobOffer.updateMany({
      where: { id: { in: expiredIds } },
      data: { status: JobOfferStatus.EXPIRED },
    });

    // Notify both parties for each expired offer
    for (const offer of expiredOffers) {
      await this.notificationsService.notifyJobOfferExpired(offer);
    }

    return { expired: expiredOffers.length };
  }
}
