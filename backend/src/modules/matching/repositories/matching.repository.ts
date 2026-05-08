import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  IMatchingRepository,
  RecommendedMatch,
} from '../interfaces/matching-repository.interface';

// Re-export type for backward compatibility
export type { RecommendedMatch };

@Injectable()
export class MatchingRepository implements IMatchingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findRecommendationsForUser(userId: string, limit: number = 5): Promise<RecommendedMatch[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      return [];
    }

    // Get user's active trips to find matching requests
    const userTrips = await this.prisma.trip.findMany({
      where: {
        travelerId: userId,
        status: 'ACTIVE',
      },
      select: {
        originCity: true,
        destCity: true,
        departureDate: true,
        remainingKg: true,
      },
    });

    // Get user's active requests to find matching trips
    const userRequests = await this.prisma.request.findMany({
      where: {
        senderId: userId,
        status: 'OPEN',
      },
      select: {
        pickupCity: true,
        dropoffCity: true,
        neededBy: true,
        weightKg: true,
      },
    });

    const recommendations: RecommendedMatch[] = [];

    // Find matching requests for user's trips
    if (userTrips.length > 0) {
      const matchingRequests = await this.findMatchingRequests(userTrips, userId, limit);
      recommendations.push(...matchingRequests);
    }

    // Find matching trips for user's requests
    if (userRequests.length > 0 && recommendations.length < limit) {
      const matchingTrips = await this.findMatchingTrips(
        userRequests,
        userId,
        limit - recommendations.length
      );
      recommendations.push(...matchingTrips);
    }

    return recommendations.slice(0, limit);
  }

  private async findMatchingRequests(
    userTrips: any[],
    userId: string,
    limit: number
  ): Promise<RecommendedMatch[]> {
    const requests = await this.prisma.request.findMany({
      where: {
        senderId: { not: userId },
        status: 'OPEN',
        OR: userTrips.map(trip => ({
          pickupCity: trip.originCity,
          dropoffCity: trip.destCity,
          weightKg: { lte: trip.remainingKg },
          neededBy: { gte: trip.departureDate },
        })),
      },
      take: limit,
      include: {
        sender: {
          select: {
            fullName: true,
            avatarUrl: true,
            rating: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return requests.map(request => ({
      id: request.id,
      title: `Delivery Request: ${request.itemTitle}`,
      description: `${request.pickupCity} → ${request.dropoffCity}`,
      score: this.calculateMatchScore(request),
      avatar: request.sender.avatarUrl,
      userName: request.sender.fullName,
      location: request.pickupCity,
      price: Number(request.budget),
    }));
  }

  private async findMatchingTrips(
    userRequests: any[],
    userId: string,
    limit: number
  ): Promise<RecommendedMatch[]> {
    const trips = await this.prisma.trip.findMany({
      where: {
        travelerId: { not: userId },
        status: 'ACTIVE',
        OR: userRequests.map(request => ({
          originCity: request.pickupCity,
          destCity: request.dropoffCity,
          remainingKg: { gte: request.weightKg },
          departureDate: { lte: request.neededBy },
        })),
      },
      take: limit,
      include: {
        traveler: {
          select: {
            fullName: true,
            avatarUrl: true,
            rating: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return trips.map(trip => ({
      id: trip.id,
      title: `Available Trip: ${trip.originCity} → ${trip.destCity}`,
      description: `${trip.remainingKg}kg available on ${trip.departureDate.toLocaleDateString()}`,
      score: this.calculateTripMatchScore(trip),
      avatar: trip.traveler.avatarUrl,
      userName: trip.traveler.fullName,
      location: trip.originCity,
      price: Number(trip.pricePerKg),
    }));
  }

  private calculateMatchScore(request: any): number {
    // Simple scoring based on rating and recency
    const ratingScore = request.sender.rating * 20; // Max 100
    const recencyScore = Math.max(0, 100 - this.daysSince(request.createdAt) * 10);
    return Math.min(100, (ratingScore + recencyScore) / 2);
  }

  private calculateTripMatchScore(trip: any): number {
    const ratingScore = trip.traveler.rating * 20;
    const recencyScore = Math.max(0, 100 - this.daysSince(trip.createdAt) * 10);
    return Math.min(100, (ratingScore + recencyScore) / 2);
  }

  private daysSince(date: Date): number {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }
}
