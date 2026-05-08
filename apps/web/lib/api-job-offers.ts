import { api } from './api';
import { unwrapApiData } from './api-response';
import type { CreateJobOfferDto, RespondJobOfferDto } from '@carryspace/shared';

export const jobOffersApi = {
  /**
   * Create a new job offer
   */
  create: async (data: CreateJobOfferDto) => {
    const response = await api.post('/job-offers', data);
    return unwrapApiData(response.data);
  },

  /**
   * Get offers received by current user
   */
  getReceived: async () => {
    const response = await api.get('/job-offers/received');
    return unwrapApiData(response.data);
  },

  /**
   * Get offers sent by current user
   */
  getSent: async () => {
    const response = await api.get('/job-offers/sent');
    return unwrapApiData(response.data);
  },

  /**
   * Get a job offer by ID
   */
  getById: async (id: string) => {
    const response = await api.get(`/job-offers/${id}`);
    return unwrapApiData(response.data);
  },

  /**
   * Accept a job offer (creates Job)
   */
  accept: async (id: string, message?: string) => {
    const response = await api.post(`/job-offers/${id}/accept`, { message });
    return unwrapApiData(response.data);
  },

  /**
   * Reject a job offer
   */
  reject: async (id: string, message?: string) => {
    const response = await api.post(`/job-offers/${id}/reject`, { message });
    return unwrapApiData(response.data);
  },

  /**
   * Withdraw a job offer
   */
  withdraw: async (id: string) => {
    const response = await api.delete(`/job-offers/${id}`);
    return unwrapApiData(response.data);
  },

  /**
   * Get all offers for a specific request
   */
  getForRequest: async (requestId: string) => {
    const response = await api.get('/job-offers', { params: { requestId } });
    return unwrapApiData(response.data);
  },

  /**
   * Get all offers for a specific trip
   */
  getForTrip: async (tripId: string) => {
    const response = await api.get('/job-offers', { params: { tripId } });
    return unwrapApiData(response.data);
  },
};
