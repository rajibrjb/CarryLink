import { Request, RequestStatus } from '@prisma/client';
import { CreateRequestDto, UpdateRequestDto, PaginatedResult, RequestSortBy, SortOrder } from '@carryspace/shared';

export interface IRequestRepository {
  /**
   * Create a new request
   */
  create(userId: string, dto: CreateRequestDto): Promise<Request & { sender: any }>;

  /**
   * Find all requests with optional filters
   */
  findAll(filters?: {
    pickupCity?: string;
    dropoffCity?: string;
    status?: RequestStatus;
  }): Promise<(Request & { sender: any })[]>;

  /**
   * Find all requests with pagination and optional filters
   */
  findAllPaginated(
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
  ): Promise<PaginatedResult<Request & { sender: any }>>;

  /**
   * Find a request by ID
   */
  findById(id: string): Promise<Request & { sender: any }>;

  /**
   * Find requests by sender user ID
   */
  findByUserId(userId: string): Promise<(Request & { sender: any })[]>;

  /**
   * Update a request
   */
  update(id: string, dto: UpdateRequestDto): Promise<Request & { sender: any }>;

  /**
   * Delete a request
   */
  delete(id: string): Promise<void>;

  /**
   * Get job offers for a request
   */
  getJobOffers(requestId: string): Promise<any[]>;

  /**
   * Check if request exists
   */
  exists(id: string): Promise<boolean>;
}
