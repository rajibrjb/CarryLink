import { PaginatedResult } from '@carryspace/shared';

/**
 * Base repository interface that all repositories should implement
 */
export interface IBaseRepository<T, TCreate, TUpdate, TFilters = any> {
  /**
   * Create a new entity
   */
  create(userId: string, data: TCreate): Promise<T>;

  /**
   * Find all entities with optional filters
   */
  findAll(filters?: TFilters): Promise<T[]>;

  /**
   * Find all entities with pagination and optional filters
   */
  findAllPaginated(
    page: number,
    limit: number,
    filters?: TFilters,
    sort?: {
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<PaginatedResult<T>>;

  /**
   * Find an entity by ID
   */
  findById(id: string): Promise<T | null>;

  /**
   * Update an entity
   */
  update(id: string, data: TUpdate): Promise<T>;

  /**
   * Delete an entity
   */
  delete(id: string): Promise<void>;

  /**
   * Check if an entity exists
   */
  exists(id: string): Promise<boolean>;
}
