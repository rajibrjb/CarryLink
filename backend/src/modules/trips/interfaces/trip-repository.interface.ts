import { Trip, TripStatus } from '@prisma/client';
import { CreateTripDto, UpdateTripDto } from '@carryspace/shared';

export interface ITripRepository {
  /**
   * Create a new trip
   */
  create(userId: string, dto: CreateTripDto): Promise<Trip & { traveler: any }>;

  /**
   * Find all trips with optional filters
   */
  findAll(filters?: {
    originCity?: string;
    destCity?: string;
    status?: TripStatus;
  }): Promise<(Trip & { traveler: any })[]>;

  /**
   * Find a trip by ID
   */
  findById(id: string): Promise<Trip & { traveler: any }>;

  /**
   * Find trips by traveler user ID
   */
  findByUserId(userId: string): Promise<(Trip & { traveler: any })[]>;

  /**
   * Update a trip
   */
  update(id: string, dto: UpdateTripDto): Promise<Trip & { traveler: any }>;

  /**
   * Delete a trip
   */
  delete(id: string): Promise<void>;

  /**
   * Check if trip exists
   */
  exists(id: string): Promise<boolean>;
}
