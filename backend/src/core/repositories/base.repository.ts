import { PrismaService } from '../database/prisma.service';
import { PaginatedResult } from '@carryspace/shared';
import { IBaseRepository } from './base-repository.interface';

export interface BaseRepositoryConfig {
  /**
   * Prisma model name (e.g., 'trip', 'request', 'user')
   */
  modelName: string;

  /**
   * Fields to include in queries
   */
  include?: Record<string, any>;

  /**
   * Fields to select in queries
   */
  select?: Record<string, any>;

  /**
   * Default order by
   */
  defaultOrderBy?: Record<string, 'asc' | 'desc'>;
}

/**
 * Base repository with common CRUD operations and pagination
 */
export abstract class BaseRepository<T, TCreate, TUpdate, TFilters = any>
  implements IBaseRepository<T, TCreate, TUpdate, TFilters>
{
  protected readonly model: any;
  protected readonly config: BaseRepositoryConfig;

  constructor(
    protected readonly prisma: PrismaService,
    config: BaseRepositoryConfig
  ) {
    this.config = config;
    this.model = this.prisma[config.modelName];

    if (!this.model) {
      throw new Error(`Model ${config.modelName} not found in Prisma client`);
    }
  }

  /**
   * Get the include/select config for queries
   */
  protected getQueryConfig(): any {
    const config: any = {};
    if (this.config.include) {
      config.include = this.config.include;
    }
    if (this.config.select) {
      config.select = this.config.select;
    }
    return config;
  }

  /**
   * Build where clause from filters
   * Override this method in child classes for custom filter logic
   */
  protected buildWhereClause(filters?: TFilters): any {
    return filters || {};
  }

  /**
   * Build order by clause from sort parameters
   * Override this method in child classes for custom sort logic
   */
  protected buildOrderByClause(sort?: {
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): any {
    if (sort?.sortBy) {
      return { [sort.sortBy]: sort.sortOrder || 'asc' };
    }
    return this.config.defaultOrderBy || { createdAt: 'desc' };
  }

  /**
   * Create a new entity
   * Note: Override this method in child classes for custom create logic
   */
  async create(userId: string, data: TCreate): Promise<T> {
    return this.model.create({
      data,
      ...this.getQueryConfig(),
    });
  }

  /**
   * Find all entities with optional filters
   */
  async findAll(filters?: TFilters): Promise<T[]> {
    const where = this.buildWhereClause(filters);
    const orderBy = this.buildOrderByClause();

    return this.model.findMany({
      where,
      orderBy,
      ...this.getQueryConfig(),
    });
  }

  /**
   * Find all entities with pagination and optional filters
   */
  async findAllPaginated(
    page: number,
    limit: number,
    filters?: TFilters,
    sort?: {
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<PaginatedResult<T>> {
    const skip = (page - 1) * limit;
    const where = this.buildWhereClause(filters);
    const orderBy = this.buildOrderByClause(sort);

    const [data, total] = await Promise.all([
      this.model.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        ...this.getQueryConfig(),
      }),
      this.model.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  /**
   * Find an entity by ID
   */
  async findById(id: string): Promise<T | null> {
    return this.model.findUnique({
      where: { id },
      ...this.getQueryConfig(),
    });
  }

  /**
   * Update an entity
   */
  async update(id: string, data: TUpdate): Promise<T> {
    return this.model.update({
      where: { id },
      data,
      ...this.getQueryConfig(),
    });
  }

  /**
   * Delete an entity
   */
  async delete(id: string): Promise<void> {
    await this.model.delete({ where: { id } });
  }

  /**
   * Check if an entity exists
   */
  async exists(id: string): Promise<boolean> {
    const entity = await this.model.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!entity;
  }
}
