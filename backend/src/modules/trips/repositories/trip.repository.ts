import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { BaseRepository } from '../../../core/repositories/base.repository';
import { CreateTripDto, UpdateTripDto, TripSortBy, SortOrder } from '@carryspace/shared';
import { Trip, TripStatus } from '@prisma/client';
import { ITripRepository } from '../interfaces/trip-repository.interface';

const TRIP_SELECT = {
  traveler: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
      rating: true,
      totalReviews: true,
    },
  },
};

interface TripFilters {
  originCity?: string;
  destCity?: string;
  status?: TripStatus | string;
}

@Injectable()
export class TripRepository
  extends BaseRepository<Trip & { traveler: any }, CreateTripDto, UpdateTripDto, TripFilters>
  implements ITripRepository
{
  constructor(prisma: PrismaService) {
    super(prisma, {
      modelName: 'trip',
      include: TRIP_SELECT,
      defaultOrderBy: { departureDate: 'asc' },
    });
  }

  /**
   * Build where clause with case-insensitive city search
   */
  protected buildWhereClause(filters?: TripFilters): any {
    if (!filters) return {};

    return {
      ...(filters.originCity && {
        originCity: { contains: filters.originCity, mode: 'insensitive' },
      }),
      ...(filters.destCity && {
        destCity: { contains: filters.destCity, mode: 'insensitive' },
      }),
      ...(filters.status && { status: filters.status }),
    };
  }

  /**
   * Build order by clause with trip-specific sort fields
   */
  protected buildOrderByClause(sort?: {
    sortBy?: string | TripSortBy;
    sortOrder?: 'asc' | 'desc' | SortOrder;
  }): any {
    if (sort?.sortBy) {
      return { [sort.sortBy]: sort.sortOrder || 'asc' };
    }
    return { departureDate: 'asc' };
  }

  /**
   * Create a new trip
   */
  async create(userId: string, dto: CreateTripDto): Promise<Trip & { traveler: any }> {
    return this.model.create({
      data: {
        travelerId: userId,
        originCity: dto.originCity,
        originCountry: dto.originCountry,
        originLat: dto.originLat,
        originLng: dto.originLng,
        destCity: dto.destCity,
        destCountry: dto.destCountry,
        destLat: dto.destLat,
        destLng: dto.destLng,
        departureDate: dto.departureDate,
        arrivalDate: dto.arrivalDate,
        transportType: dto.transportType || 'flight',
        capacityKg: dto.capacityKg,
        remainingKg: dto.capacityKg,
        pricePerKg: dto.pricePerKg,
        currency: dto.currency || 'USD',
        luggagePhotos: dto.luggagePhotos || [],
        notes: dto.notes,
        blockedCategories: dto.blockedCategories || [],
      },
      include: TRIP_SELECT,
    });
  }

  /**
   * Find trips by traveler user ID
   */
  async findByUserId(userId: string): Promise<(Trip & { traveler: any })[]> {
    return this.model.findMany({
      where: { travelerId: userId },
      orderBy: { departureDate: 'desc' },
      include: TRIP_SELECT,
    });
  }
}
