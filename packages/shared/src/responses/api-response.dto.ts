/**
 * Standard API Response Envelope
 * All API responses follow this format for consistency
 */

export interface ApiMetadata {
  timestamp: string;
  requestId?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiErrorDetails {
  code: string;
  message: string;
  details?: any;
}

export class SuccessResponse<T = any> {
  success: true;
  data: T;
  metadata: Omit<ApiMetadata, 'pagination'> & {
    pagination?: {
      page: number;
      limit: number;
      total: number;
    };
  };

  constructor(
    data: T,
    metadata?: {
      timestamp?: string;
      requestId?: string;
      pagination?: {
        page: number;
        limit: number;
        total: number;
      };
    }
  ) {
    this.success = true;
    this.data = data;
    this.metadata = {
      timestamp: metadata?.timestamp || new Date().toISOString(),
      requestId: metadata?.requestId,
      pagination: metadata?.pagination,
    };
  }
}

export class ErrorResponse {
  success: false;
  error: ApiErrorDetails;
  metadata: {
    timestamp: string;
  };

  constructor(
    code: string,
    message: string,
    details?: any
  ) {
    this.success = false;
    this.error = {
      code,
      message,
      details,
    };
    this.metadata = {
      timestamp: new Date().toISOString(),
    };
  }
}

export type ApiResponse<T = any> = SuccessResponse<T> | ErrorResponse;
