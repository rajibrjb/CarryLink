import { SuccessResponse, ErrorResponse } from '@carryspace/shared';

/**
 * Base controller class providing standardized response handling
 * All controllers should extend this class to ensure consistent API responses
 */
export class BaseController {
  /**
   * Returns a success response with data
   * @param data The response data
   * @param metadata Optional metadata (requestId, etc)
   */
  protected success<T = any>(
    data: T,
    metadata?: {
      timestamp?: string;
      requestId?: string;
    }
  ): SuccessResponse<T> {
    return new SuccessResponse(data, metadata);
  }

  /**
   * Returns a paginated success response
   * @param data Array of items
   * @param page Current page number
   * @param limit Items per page
   * @param total Total number of items
   */
  protected successPaginated<T = any>(
    data: T[],
    page: number,
    limit: number,
    total: number
  ): SuccessResponse<T[]> {
    return new SuccessResponse(data, {
      timestamp: new Date().toISOString(),
      pagination: { page, limit, total },
    });
  }
}
