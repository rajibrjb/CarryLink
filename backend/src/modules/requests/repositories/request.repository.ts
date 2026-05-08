import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { BaseRepository } from '../../../core/repositories/base.repository';
import { CreateRequestDto, UpdateRequestDto, RequestSortBy, SortOrder } from '@carryspace/shared';
import { Request, RequestStatus } from '@prisma/client';
import { IRequestRepository } from '../interfaces/request-repository.interface';

const REQUEST_SELECT = {
  sender: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
      rating: true,
      totalReviews: true,
    },
  },
};

interface RequestFilters {
  pickupCity?: string;
  dropoffCity?: string;
  status?: RequestStatus | string;
}

@Injectable()
export class RequestRepository
  extends BaseRepository<Request & { sender: any }, CreateRequestDto, UpdateRequestDto, RequestFilters>
  implements IRequestRepository
{
  constructor(prisma: PrismaService) {
    super(prisma, {
      modelName: 'request',
      include: REQUEST_SELECT,
      defaultOrderBy: { neededBy: 'asc' },
    });
  }

  /**
   * Build where clause with case-insensitive city search
   */
  protected buildWhereClause(filters?: RequestFilters): any {
    if (!filters) return {};

    return {
      ...(filters.pickupCity && {
        pickupCity: { contains: filters.pickupCity, mode: 'insensitive' },
      }),
      ...(filters.dropoffCity && {
        dropoffCity: { contains: filters.dropoffCity, mode: 'insensitive' },
      }),
      ...(filters.status && { status: filters.status }),
    };
  }

  /**
   * Build order by clause with request-specific sort fields
   */
  protected buildOrderByClause(sort?: {
    sortBy?: string | RequestSortBy;
    sortOrder?: 'asc' | 'desc' | SortOrder;
  }): any {
    if (sort?.sortBy) {
      return { [sort.sortBy]: sort.sortOrder || 'asc' };
    }
    return { neededBy: 'asc' };
  }

  /**
   * Create a new request
   */
  async create(userId: string, dto: CreateRequestDto): Promise<Request & { sender: any }> {
    return this.model.create({
      data: {
        senderId: userId,
        pickupCity: dto.pickupCity,
        pickupCountry: dto.pickupCountry,
        pickupAddress: dto.pickupAddress,
        pickupLat: dto.pickupLat,
        pickupLng: dto.pickupLng,
        dropoffCity: dto.dropoffCity,
        dropoffCountry: dto.dropoffCountry,
        dropoffAddress: dto.dropoffAddress,
        dropoffLat: dto.dropoffLat,
        dropoffLng: dto.dropoffLng,
        itemTitle: dto.itemTitle,
        itemDescription: dto.itemDescription,
        itemPhotos: dto.itemPhotos || [],
        itemCategory: dto.itemCategory,
        weightKg: dto.weightKg,
        dimensionsCm: dto.dimensionsCm,
        budget: dto.budget,
        currency: dto.currency || 'USD',
        neededBy: dto.neededBy,
        isFragile: dto.isFragile || false,
      },
      include: REQUEST_SELECT,
    });
  }

  /**
   * Find requests by sender user ID
   */
  async findByUserId(userId: string): Promise<(Request & { sender: any })[]> {
    return this.model.findMany({
      where: { senderId: userId },
      orderBy: { neededBy: 'desc' },
      include: REQUEST_SELECT,
    });
  }

  /**
   * Get job offers for a request
   */
  async getJobOffers(requestId: string): Promise<any[]> {
    return this.prisma.job.findMany({
      where: { requestId },
      include: {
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
          },
        },
        traveler: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            rating: true,
            totalReviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
