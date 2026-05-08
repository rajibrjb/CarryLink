import { Injectable, NotFoundException, ForbiddenException, Inject } from '@nestjs/common';
import { CreateRequestDto, UpdateRequestDto, PaginatedResult, RequestSortBy, SortOrder } from '@carryspace/shared';
import { MatchingService } from '../matching/matching.service';
import { RequestStatus, TripStatus, Request } from '@prisma/client';
import { IRequestRepository } from './interfaces/request-repository.interface';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class RequestsService {
  constructor(
    @Inject('IRequestRepository')
    private readonly requestRepository: IRequestRepository,
    private readonly matchingService: MatchingService,
    private readonly prisma: PrismaService,
  ) {}

  async create(userId: string, dto: CreateRequestDto) {
    return this.requestRepository.create(userId, dto);
  }

  async findAll(filters?: {
    pickupCity?: string;
    dropoffCity?: string;
    status?: RequestStatus;
  }) {
    return this.requestRepository.findAll(filters);
  }

  async findAllPaginated(
    page: number,
    limit: number,
    filters?: {
      pickupCity?: string;
      dropoffCity?: string;
      status?: string;
    },
    sort?: {
      sortBy?: RequestSortBy;
      sortOrder?: SortOrder;
    }
  ): Promise<PaginatedResult<Request & { sender: any }>> {
    return this.requestRepository.findAllPaginated(page, limit, filters, sort);
  }

  async findOne(id: string) {
    const request = await this.requestRepository.findById(id);

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    return request;
  }

  async update(id: string, userId: string, dto: UpdateRequestDto) {
    const request = await this.findOne(id);

    if (request.senderId !== userId) {
      throw new ForbiddenException('You can only update your own requests');
    }

    return this.requestRepository.update(id, dto);
  }

  async remove(id: string, userId: string) {
    const request = await this.findOne(id);

    if (request.senderId !== userId) {
      throw new ForbiddenException('You can only delete your own requests');
    }

    await this.requestRepository.delete(id);
    return request;
  }

  async findByUser(userId: string) {
    return this.requestRepository.findByUserId(userId);
  }

  async findMatchingTrips(requestId: string) {
    const request = await this.findOne(requestId);

    const allTrips = await this.prisma.trip.findMany({
      where: { status: TripStatus.ACTIVE },
      include: {
        traveler: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            rating: true,
            totalReviews: true,
          },
        },
      },
    });

    return this.matchingService.findMatchingTrips(allTrips, request);
  }

  async getRequestJobs(requestId: string, userId: string) {
    const request = await this.findOne(requestId);

    if (request.senderId !== userId) {
      throw new ForbiddenException('You can only view job offers for your own requests');
    }

    return this.requestRepository.getJobOffers(requestId);
  }
}
