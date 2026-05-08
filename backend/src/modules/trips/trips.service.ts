import { Injectable, NotFoundException, ForbiddenException, Inject } from '@nestjs/common';
import { CreateTripDto, UpdateTripDto, PaginatedResult, TripSortBy, SortOrder } from '@carryspace/shared';
import { TripStatus, Trip } from '@prisma/client';
import { ITripRepository } from './interfaces/trip-repository.interface';

@Injectable()
export class TripsService {
  constructor(
    @Inject('ITripRepository')
    private readonly tripRepository: ITripRepository,
  ) {}

  async create(userId: string, dto: CreateTripDto) {
    return this.tripRepository.create(userId, dto);
  }

  async findAll(filters?: {
    originCity?: string;
    destCity?: string;
    status?: TripStatus;
  }) {
    return this.tripRepository.findAll(filters);
  }

  async findAllPaginated(
    page: number,
    limit: number,
    filters?: {
      originCity?: string;
      destCity?: string;
      status?: string;
    },
    sort?: {
      sortBy?: TripSortBy;
      sortOrder?: SortOrder;
    }
  ): Promise<PaginatedResult<Trip & { traveler: any }>> {
    return this.tripRepository.findAllPaginated(page, limit, filters, sort);
  }

  async findOne(id: string) {
    const trip = await this.tripRepository.findById(id);

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return trip;
  }

  async update(id: string, userId: string, dto: UpdateTripDto) {
    const trip = await this.findOne(id);

    if (trip.travelerId !== userId) {
      throw new ForbiddenException('You can only update your own trips');
    }

    return this.tripRepository.update(id, dto);
  }

  async remove(id: string, userId: string) {
    const trip = await this.findOne(id);

    if (trip.travelerId !== userId) {
      throw new ForbiddenException('You can only delete your own trips');
    }

    await this.tripRepository.delete(id);
    return trip;
  }

  async findByUser(userId: string) {
    return this.tripRepository.findByUserId(userId);
  }
}
