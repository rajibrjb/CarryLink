import { JobOffer, JobOfferStatus } from '@prisma/client';
import { CreateJobOfferDto, FindAllJobOffersDto, PaginatedResult } from '@carryspace/shared';

export interface IJobOfferRepository {
  /**
   * Create a new job offer
   */
  create(data: any): Promise<any>;

  /**
   * Find all job offers with pagination and filters
   */
  findAllPaginated(
    page: number,
    limit: number,
    filters?: {
      tripId?: string;
      requestId?: string;
      status?: JobOfferStatus;
    },
    sort?: {
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<PaginatedResult<any>>;

  /**
   * Find a job offer by ID
   */
  findById(id: string): Promise<any>;

  /**
   * Find offers for a specific request
   */
  findByRequestId(requestId: string): Promise<any[]>;

  /**
   * Find offers for a specific trip
   */
  findByTripId(tripId: string): Promise<any[]>;

  /**
   * Find offers by user ID (as initiator or recipient)
   */
  findByUserId(userId: string, type: 'received' | 'sent'): Promise<any[]>;

  /**
   * Find duplicate pending offer for same trip-request pair
   */
  findDuplicate(tripId: string, requestId: string, excludeId?: string): Promise<any>;

  /**
   * Find expired offers
   */
  findExpired(): Promise<any[]>;

  /**
   * Update a job offer
   */
  update(id: string, data: any): Promise<any>;

  /**
   * Delete a job offer
   */
  delete(id: string): Promise<void>;
}
