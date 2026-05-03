import { Injectable } from '@nestjs/common';
import { UserStatsRepository, DashboardStats } from '../repositories/user-stats.repository';
import { UserActivityRepository, Activity } from '../repositories/user-activity.repository';
import { UserEarningsRepository, EarningsDataPoint, EarningsPeriod } from '../repositories/user-earnings.repository';

@Injectable()
export class DashboardService {
  constructor(
    private readonly statsRepository: UserStatsRepository,
    private readonly activityRepository: UserActivityRepository,
    private readonly earningsRepository: UserEarningsRepository,
  ) {}

  async getStats(userId: string): Promise<DashboardStats> {
    return this.statsRepository.getDashboardStats(userId);
  }

  async getActivity(userId: string, limit: number = 10): Promise<Activity[]> {
    return this.activityRepository.getRecentActivities(userId, limit);
  }

  async getEarnings(userId: string, period: EarningsPeriod = 'week'): Promise<EarningsDataPoint[]> {
    return this.earningsRepository.getEarningsData(userId, period);
  }
}
