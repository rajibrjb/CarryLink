import { api } from './api';
import { unwrapApiData } from './api-response';

export interface DashboardStats {
  activeTrips: number;
  activeRequests: number;
  activeJobs: number;
  totalEarnings: number;
}

export interface RecommendedMatch {
  id: string;
  title: string;
  description: string;
  score: number;
  avatar?: string;
  userName?: string;
  location?: string;
  price?: number;
}

export interface Activity {
  id: string;
  title: string;
  description?: string;
  timestamp: Date;
  variant?: 'default' | 'success' | 'warning' | 'error';
  icon?: string;
}

export const dashboardAPI = {
  // Get user dashboard statistics
  getStats: async (): Promise<DashboardStats> => {
    try {
      const response = await api.get('/users/me/stats');
      return unwrapApiData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      throw error;
    }
  },

  // Get recommended matches for user
  getRecommendedMatches: async (limit: number = 5): Promise<RecommendedMatch[]> => {
    try {
      const response = await api.get('/matching/recommendations', {
        params: { limit },
      });
      return unwrapApiData(response.data);
    } catch (error) {
      console.error('Failed to fetch recommended matches:', error);
      return [];
    }
  },

  // Get recent activity
  getActivity: async (limit: number = 10): Promise<Activity[]> => {
    try {
      const response = await api.get('/users/me/activity', {
        params: { limit },
      });
      return unwrapApiData(response.data);
    } catch (error) {
      console.error('Failed to fetch activity:', error);
      return [];
    }
  },

  // Get earnings data for chart
  getEarningsData: async (period: 'week' | 'month' | 'year' = 'week') => {
    try {
      const response = await api.get('/users/me/earnings', {
        params: { period },
      });
      return unwrapApiData(response.data);
    } catch (error) {
      console.error('Failed to fetch earnings data:', error);
      return [];
    }
  },
};
