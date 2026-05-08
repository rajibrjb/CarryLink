export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  metadata?: ApiMetadata;
};

export type ApiPagination = {
  page: number;
  limit: number;
  total: number;
};

export type ApiMetadata = {
  timestamp?: string;
  pagination?: ApiPagination;
  [key: string]: unknown;
};

export function isApiEnvelope<T = unknown>(payload: unknown): payload is ApiEnvelope<T> {
  return (
    payload !== null &&
    typeof payload === 'object' &&
    'data' in payload &&
    'success' in payload
  );
}

export function unwrapApiData<T>(payload: T | ApiEnvelope<T>): T {
  if (isApiEnvelope<T>(payload)) {
    return payload.data;
  }

  return payload as T;
}

export function unwrapApiMetadata(payload: unknown): ApiMetadata | undefined {
  return isApiEnvelope(payload) ? payload.metadata : undefined;
}

export function unwrapApiPagination(payload: unknown): ApiPagination | undefined {
  return unwrapApiMetadata(payload)?.pagination;
}
