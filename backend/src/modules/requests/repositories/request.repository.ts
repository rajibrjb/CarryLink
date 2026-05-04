import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateRequestDto, UpdateRequestDto } from '@carryspace/shared';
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

@Injectable()
export class RequestRepository implements IRequestRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateRequestDto): Promise<Request & { sender: any }> {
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
      include: REQUEST_SELECT,
    });
  }

  async findAll(filters?: {
    pickupCity?: string;
    dropoffCity?: string;
    status?: RequestStatus;
  }): Promise<(Request & { sender: any })[]> {
    return this.prisma.request.findMany({
      where: {
        ...(filters?.pickupCity && {
          pickupCity: { contains: filters.pickupCity, mode: 'insensitive' },
        }),
        ...(filters?.dropoffCity && {
          dropoffCity: { contains: filters.dropoffCity, mode: 'insensitive' },
        }),
        ...(filters?.status && { status: filters.status }),
      },
      include: REQUEST_SELECT,
      orderBy: { neededBy: 'asc' },
    });
  }

  async findById(id: string): Promise<Request & { sender: any }> {
    return this.prisma.request.findUnique({
      where: { id },
      include: REQUEST_SELECT,
    });
  }

  async findByUserId(userId: string): Promise<(Request & { sender: any })[]> {
    return this.prisma.request.findMany({
      where: { senderId: userId },
      orderBy: { neededBy: 'desc' },
      include: REQUEST_SELECT,
    });
  }

  async update(id: string, dto: UpdateRequestDto): Promise<Request & { sender: any }> {
    return this.prisma.request.update({
      where: { id },
      data: dto,
      include: REQUEST_SELECT,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.request.delete({ where: { id } });
  }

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

  async exists(id: string): Promise<boolean> {
    const request = await this.prisma.request.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!request;
  }
}
