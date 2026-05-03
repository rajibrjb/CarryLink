'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { StatCard } from '../ui/stat-card';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Package, Send, Briefcase, DollarSign } from 'lucide-react';

interface StatsOverviewProps {
  stats?: {
    activeTrips: number;
    activeRequests: number;
    activeJobs: number;
    totalEarnings: number;
  };
  loading?: boolean;
  onStatClick?: (stat: 'trips' | 'requests' | 'jobs' | 'earnings') => void;
}

const StatsOverview: React.FC<StatsOverviewProps> = ({
  stats = { activeTrips: 0, activeRequests: 0, activeJobs: 0, totalEarnings: 0 },
  loading = false,
  onStatClick,
}) => {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      <motion.div variants={itemVariants}>
        <StatCard
          title="Active Trips"
          value={stats.activeTrips}
          icon={<Package size={20} />}
          loading={loading}
          onClick={() => onStatClick?.('trips')}
          trend={stats.activeTrips > 0 ? 'up' : undefined}
          trendPercent={stats.activeTrips > 0 ? 12 : 0}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Active Requests"
          value={stats.activeRequests}
          icon={<Send size={20} />}
          loading={loading}
          onClick={() => onStatClick?.('requests')}
          trend={stats.activeRequests > 0 ? 'up' : undefined}
          trendPercent={stats.activeRequests > 0 ? 8 : 0}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Active Jobs"
          value={stats.activeJobs}
          icon={<Briefcase size={20} />}
          loading={loading}
          onClick={() => onStatClick?.('jobs')}
          trend={stats.activeJobs > 0 ? 'up' : undefined}
          trendPercent={stats.activeJobs > 0 ? 5 : 0}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Total Earnings"
          value={`$${stats.totalEarnings}`}
          icon={<DollarSign size={20} />}
          loading={loading}
          onClick={() => onStatClick?.('earnings')}
          trend={stats.totalEarnings > 0 ? 'up' : undefined}
          trendPercent={stats.totalEarnings > 0 ? 15 : 0}
        />
      </motion.div>
    </motion.div>
  );
};

export { StatsOverview };
