'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { PageHeader } from '@/components/layout/page-header';
import { StatsOverview } from '@/components/dashboard/stats-overview';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { RecommendedMatches } from '@/components/dashboard/recommended-matches';
import { EarningsChart } from '@/components/dashboard/earnings-chart';
import { UserProfileCard } from '@/components/dashboard/user-profile-card';
import { useDashboardData } from '@/hooks/useDashboardData';
import { containerVariants } from '@/lib/animations';

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const { stats, activity, matches, earnings, isLoading } = useDashboardData(!!user);

  // Show loading if user is not available (during logout/redirect)
  if (!user) {
    return (
      <AuthLayout>
        <div className="min-h-screen flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="h-8 w-8 border-2 border-primary-600 border-t-transparent rounded-full"
          />
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 py-8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <PageHeader
            title={`Welcome back, ${user.fullName?.split(' ')[0]}!`}
            description="Your CarrySpace dashboard - manage your trips, requests, and earnings"
          />

          {/* Stats Overview */}
          <div className="mb-8">
            <StatsOverview
              stats={stats || { activeTrips: 0, activeRequests: 0, activeJobs: 0, totalEarnings: 0 }}
              loading={isLoading}
              onStatClick={(stat) => {
                if (stat === 'trips') router.push('/trips');
                if (stat === 'requests') router.push('/requests');
                if (stat === 'jobs') router.push('/jobs');
              }}
            />
          </div>

          {/* Quick Actions Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Get Started</h2>
            <QuickActions
              onPostTrip={() => router.push('/trips/new')}
              onSendRequest={() => router.push('/requests/new')}
            />
          </div>

          {/* Main Grid - Activity & Earnings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Activity Feed - Takes 2 columns */}
            <div className="lg:col-span-2">
              <ActivityFeed
                activities={activity?.map((item) => ({
                  id: item.id,
                  title: item.title,
                  description: item.description,
                  timestamp: item.timestamp,
                  variant: (item.variant as 'default' | 'success' | 'warning' | 'error') || 'default',
                }))}
                loading={isLoading}
                onViewDetails={(id) => {
                  // Navigate to the relevant page based on activity type
                  router.push(`/jobs`);
                }}
              />
            </div>

            {/* User Profile Card */}
            <div>
              <UserProfileCard
                userName={user.fullName || 'User'}
                userEmail={user.email}
                avatar={user.avatar}
                rating={4.8}
                reviewCount={24}
                kycStatus={user.kycStatus as 'VERIFIED' | 'PENDING' | 'REJECTED'}
                onEditProfile={() => router.push('/profile')}
                onCompleteKyc={() => router.push('/kyc')}
              />
            </div>
          </div>

          {/* Lower Grid - Earnings & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Earnings Chart - Takes 2 columns */}
            <div className="lg:col-span-2">
              <EarningsChart
                data={earnings}
                loading={isLoading}
                onPeriodChange={(period) => {
                  // Will refetch with new period
                }}
              />
            </div>

            {/* Recommended Matches */}
            <div>
              <RecommendedMatches
                matches={matches}
                loading={isLoading}
                onAccept={(id) => {
                  // Handle accept
                  router.push(`/jobs/${id}`);
                }}
                onView={(id) => {
                  router.push(`/jobs/${id}`);
                }}
                onViewAll={() => router.push('/matching')}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </AuthLayout>
  );
}
