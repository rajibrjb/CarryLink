// backend/src/modules/matching/matching.service.ts
import { Injectable } from '@nestjs/common';
import { Trip, Request, TripStatus, RequestStatus } from '@prisma/client';

export interface MatchResult {
  isMatch: boolean;
  score?: number;
  reason?: string;
}

@Injectable()
export class MatchingService {
  isMatch(trip: Trip, request: Request): MatchResult {
    // Check status
    if (trip.status !== TripStatus.ACTIVE) {
      return { isMatch: false, reason: 'Trip is not active' };
    }
    if (request.status !== RequestStatus.OPEN) {
      return { isMatch: false, reason: 'Request is not open' };
    }

    // Check route (case-insensitive)
    if (
      trip.originCity.toLowerCase() !== request.pickupCity.toLowerCase() ||
      trip.destCity.toLowerCase() !== request.dropoffCity.toLowerCase()
    ) {
      return { isMatch: false, reason: 'Route does not match' };
    }

    // Check capacity
    if (trip.remainingKg < request.weightKg) {
      return { isMatch: false, reason: 'Insufficient capacity' };
    }

    // Check date
    if (trip.departureDate > request.neededBy) {
      return { isMatch: false, reason: 'Trip departs after needed-by date' };
    }

    // Check blocked categories (handle null as empty array)
    const blockedCategories = trip.blockedCategories || [];
    if (blockedCategories.includes(request.itemCategory)) {
      return { isMatch: false, reason: 'Item category is blocked by traveler' };
    }

    // Calculate score
    let score = 100; // Base score

    // Budget bonus: if total cost is within budget
    if (request.budget) {
      const totalCost = trip.pricePerKg * request.weightKg;
      if (totalCost <= request.budget) {
        score += 50; // Significant bonus for being within budget
      }
    }

    // Urgency bonus: trips departing soon are more valuable
    const now = new Date();
    const daysUntilDeparture = Math.floor(
      (trip.departureDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysUntilDeparture <= 3) {
      score += 30; // High bonus for very soon
    } else if (daysUntilDeparture <= 7) {
      score += 15; // Moderate bonus for soon
    }

    return { isMatch: true, score };
  }

  findMatchingTrips(trips: Trip[], request: Request): Trip[] {
    return trips
      .map((trip) => ({
        trip,
        matchResult: this.isMatch(trip, request),
      }))
      .filter(({ matchResult }) => matchResult.isMatch)
      .sort((a, b) => (b.matchResult.score || 0) - (a.matchResult.score || 0))
      .map(({ trip }) => trip);
  }
}
