import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateTripDto, UpdateTripDto } from '@carryspace/shared';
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

@Injectable()
export class TripRepository implements ITripRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateTripDto): Promise<Trip & { traveler: any }> {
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

  async findAll(filters?: {
    originCity?: string;
    destCity?: string;
    status?: TripStatus;
  }): Promise<(Trip & { traveler: any })[]> {
    return this.prisma.trip.findMany({
      where: {
        ...(filters?.originCity && {
          originCity: { contains: filters.originCity, mode: 'insensitive' },
        }),
        ...(filters?.destCity && {
          destCity: { contains: filters.destCity, mode: 'insensitive' },
        }),
        ...(filters?.status && { status: filters.status }),
      },
      include: TRIP_SELECT,
      orderBy: { departureDate: 'asc' },
    });
  }

  async findById(id: string): Promise<Trip & { traveler: any }> {
    return this.prisma.trip.findUnique({
      where: { id },
      include: TRIP_SELECT,
    });
  }

  async findByUserId(userId: string): Promise<(Trip & { traveler: any })[]> {
    return this.prisma.trip.findMany({
      where: { travelerId: userId },
      orderBy: { departureDate: 'desc' },
      include: TRIP_SELECT,
    });
  }

  async update(id: string, dto: UpdateTripDto): Promise<Trip & { traveler: any }> {
    return this.prisma.trip.update({
      where: { id },
      data: dto,
      include: TRIP_SELECT,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.trip.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!trip;
  }
}
