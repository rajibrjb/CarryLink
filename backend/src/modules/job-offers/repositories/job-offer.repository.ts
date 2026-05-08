import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { JobOffer, JobOfferStatus } from '@prisma/client';
import { IJobOfferRepository } from '../interfaces/job-offer-repository.interface';
import { PaginatedResult } from '@carryspace/shared';

const JOB_OFFER_INCLUDE = {
  trip: {
    select: {
      id: true,
      originCity: true,
      destCity: true,
      originCountry: true,
      destCountry: true,
      departureDate: true,
      arrivalDate: true,
      capacityKg: true,
      remainingKg: true,
      pricePerKg: true,
    },
  },
  request: {
    select: {
      id: true,
      pickupCity: true,
      dropoffCity: true,
      pickupCountry: true,
      dropoffCountry: true,
      neededBy: true,
      weightKg: true,
      itemTitle: true,
    },
  },
  initiator: {
    select: {
      id: true,
      fullName: true,
      email: true,
      avatarUrl: true,
      rating: true,
      totalReviews: true,
    },
  },
  recipient: {
    select: {
      id: true,
      fullName: true,
      email: true,
      avatarUrl: true,
      rating: true,
      totalReviews: true,
    },
  },
};

@Injectable()
export class JobOfferRepository implements IJobOfferRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new job offer
   */
  async create(data: any): Promise<any> {
    return this.prisma.jobOffer.create({
      data,
      include: JOB_OFFER_INCLUDE,
    });
  }

  /**
   * Find all job offers with pagination and filters
   */
  async findAllPaginated(
    page: number,
    limit: number,
    filters?: {
      tripId?: string;
      requestId?: string;
      status?: JobOfferStatus;
    },
    sort?: {
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<PaginatedResult<any>> {
    const where: any = {};

    if (filters?.tripId) where.tripId = filters.tripId;
    if (filters?.requestId) where.requestId = filters.requestId;
    if (filters?.status) where.status = filters.status;

    const [data, total] = await Promise.all([
      this.prisma.jobOffer.findMany({
        where,
        include: JOB_OFFER_INCLUDE,
        orderBy: sort?.sortBy ? { [sort.sortBy]: sort.sortOrder || 'desc' } : { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.jobOffer.count({ where }),
    ]);

    return {
      data,
      page,
      limit,
      total,
    };
  }

  /**
   * Find a job offer by ID
   */
  async findById(id: string): Promise<any> {
    return this.prisma.jobOffer.findUnique({
      where: { id },
      include: JOB_OFFER_INCLUDE,
    });
  }

  /**
   * Find offers for a specific request
   */
  async findByRequestId(requestId: string): Promise<any[]> {
    return this.prisma.jobOffer.findMany({
      where: { requestId },
      include: JOB_OFFER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find offers for a specific trip
   */
  async findByTripId(tripId: string): Promise<any[]> {
    return this.prisma.jobOffer.findMany({
      where: { tripId },
      include: JOB_OFFER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find offers by user ID (as initiator or recipient)
   */
  async findByUserId(userId: string, type: 'received' | 'sent'): Promise<any[]> {
    const where = type === 'received' ? { recipientId: userId } : { initiatorId: userId };

    return this.prisma.jobOffer.findMany({
      where,
      include: JOB_OFFER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find duplicate pending offer for same trip-request pair
   */
  async findDuplicate(tripId: string, requestId: string, excludeId?: string): Promise<any> {
    const where: any = {
      tripId,
      requestId,
      status: JobOfferStatus.PENDING,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    return this.prisma.jobOffer.findFirst({
      where,
      include: JOB_OFFER_INCLUDE,
    });
  }

  /**
   * Find expired offers
   */
  async findExpired(): Promise<any[]> {
    return this.prisma.jobOffer.findMany({
      where: {
        status: JobOfferStatus.PENDING,
        expiresAt: { lt: new Date() },
      },
      include: JOB_OFFER_INCLUDE,
    });
  }

  /**
   * Update a job offer
   */
  async update(id: string, data: any): Promise<any> {
    return this.prisma.jobOffer.update({
      where: { id },
      data,
      include: JOB_OFFER_INCLUDE,
    });
  }

  /**
   * Delete a job offer
   */
  async delete(id: string): Promise<void> {
    await this.prisma.jobOffer.delete({
      where: { id },
    });
  }
}
