// backend/src/modules/requests/requests.service.ts
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { RequestStatus, TripStatus } from '@prisma/client';

@Injectable()
export class RequestsService {
  constructor(
    private prisma: PrismaService,
    private matchingService: MatchingService,
  ) {}

  async create(userId: string, dto: CreateRequestDto) {
    return this.prisma.request.create({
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
      include: {
        sender: {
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
  }

  async findAll(filters?: {
    pickupCity?: string;
    dropoffCity?: string;
    status?: RequestStatus;
  }) {
    return this.prisma.request.findMany({
      where: {
        ...(filters?.pickupCity && { pickupCity: { contains: filters.pickupCity, mode: 'insensitive' } }),
        ...(filters?.dropoffCity && { dropoffCity: { contains: filters.dropoffCity, mode: 'insensitive' } }),
        ...(filters?.status && { status: filters.status }),
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            rating: true,
            totalReviews: true,
          },
        },
      },
      orderBy: { neededBy: 'asc' },
    });
  }

  async findOne(id: string) {
    const request = await this.prisma.request.findUnique({
      where: { id },
      include: {
        sender: {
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

    return this.prisma.request.update({
      where: { id },
      data: dto,
      include: {
        sender: {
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
  }

  async remove(id: string, userId: string) {
    const request = await this.findOne(id);

    if (request.senderId !== userId) {
      throw new ForbiddenException('You can only delete your own requests');
    }

    return this.prisma.request.delete({ where: { id } });
  }

  async findByUser(userId: string) {
    return this.prisma.request.findMany({
      where: { senderId: userId },
      orderBy: { neededBy: 'desc' },
      include: {
        sender: {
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
  }

  async findMatchingTrips(requestId: string) {
    const request = await this.findOne(requestId);

    // Find all active trips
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

    // Use matching service to filter and sort
    return this.matchingService.findMatchingTrips(allTrips, request);
  }

  async getRequestJobs(requestId: string, userId: string) {
    const request = await this.findOne(requestId);

    // Only the request owner can see job offers
    if (request.senderId !== userId) {
      throw new ForbiddenException('You can only view job offers for your own requests');
    }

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
