// backend/src/modules/trips/trips.service.ts
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripDto } from './dto/update-trip.dto';
import { TripStatus } from '@prisma/client';

@Injectable()
export class TripsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateTripDto) {
    return this.prisma.trip.create({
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
        remainingKg: dto.capacityKg, // Initially, remaining equals capacity
        pricePerKg: dto.pricePerKg,
        currency: dto.currency || 'USD',
        luggagePhotos: dto.luggagePhotos || [],
        notes: dto.notes,
        blockedCategories: dto.blockedCategories || [],
      },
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
  }

  async findAll(filters?: {
    originCity?: string;
    destCity?: string;
    status?: TripStatus;
  }) {
    return this.prisma.trip.findMany({
      where: {
        ...(filters?.originCity && { originCity: { contains: filters.originCity, mode: 'insensitive' } }),
        ...(filters?.destCity && { destCity: { contains: filters.destCity, mode: 'insensitive' } }),
        ...(filters?.status && { status: filters.status }),
      },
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
      orderBy: { departureDate: 'asc' },
    });
  }

  async findOne(id: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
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

    return this.prisma.trip.update({
      where: { id },
      data: dto,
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
  }

  async remove(id: string, userId: string) {
    const trip = await this.findOne(id);

    if (trip.travelerId !== userId) {
      throw new ForbiddenException('You can only delete your own trips');
    }

    return this.prisma.trip.delete({ where: { id } });
  }

  async findByUser(userId: string) {
    return this.prisma.trip.findMany({
      where: { travelerId: userId },
      orderBy: { departureDate: 'desc' },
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
  }
}
