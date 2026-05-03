// apps/web/lib/api.ts
import { ApiClientFactory } from './api/api-client-factory';

// Create singleton API client instance
export const api = ApiClientFactory.create();

export default api;
