'use client';

import { useQuery } from '@tanstack/react-query';
import { dashboardAPI, type DashboardStats, type RecommendedMatch, type Activity } from '@/lib/api-dashboard';

export const useDashboardStats = (enabled = true) => {
  return useQuery<DashboardStats>({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardAPI.getStats(),
    enabled,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useRecommendedMatches = (limit = 5, enabled = true) => {
  return useQuery<RecommendedMatch[]>({
    queryKey: ['dashboard', 'matches', limit],
    queryFn: () => dashboardAPI.getRecommendedMatches(limit),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
  });
};

export const useActivity = (limit = 10, enabled = true) => {
  return useQuery<Activity[]>({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: () => dashboardAPI.getActivity(limit),
    enabled,
    staleTime: 1000 * 60, // 1 minute
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useEarningsData = (period: 'week' | 'month' | 'year' = 'week', enabled = true) => {
  return useQuery({
    queryKey: ['dashboard', 'earnings', period],
    queryFn: () => dashboardAPI.getEarningsData(period),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // 15 minutes
  });
};

// Combined hook to fetch all dashboard data
export const useDashboardData = (enabled = true) => {
  const stats = useDashboardStats(enabled);
  const matches = useRecommendedMatches(5, enabled);
  const activity = useActivity(10, enabled);
  const earnings = useEarningsData('week', enabled);

  const isLoading = stats.isLoading || matches.isLoading || activity.isLoading || earnings.isLoading;
  const isError = stats.isError || matches.isError || activity.isError || earnings.isError;

  return {
    stats: stats.data,
    matches: matches.data,
    activity: activity.data,
    earnings: earnings.data,
    isLoading,
    isError,
    refetch: async () => {
      await Promise.all([stats.refetch(), matches.refetch(), activity.refetch(), earnings.refetch()]);
    },
  };
};
