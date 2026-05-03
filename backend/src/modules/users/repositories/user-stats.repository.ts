import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

export interface DashboardStats {
  activeTrips: number;
  activeRequests: number;
  activeJobs: number;
  totalEarnings: number;
}

@Injectable()
export class UserStatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveTripsCount(userId: string): Promise<number> {
    return this.prisma.trip.count({
      where: {
        travelerId: userId,
        status: { in: ['ACTIVE', 'DEPARTED'] },
      },
    });
  }

  async getActiveRequestsCount(userId: string): Promise<number> {
    return this.prisma.request.count({
      where: {
        senderId: userId,
        status: { in: ['OPEN', 'MATCHED'] },
      },
    });
  }

  async getActiveJobsCount(userId: string): Promise<number> {
    return this.prisma.job.count({
      where: {
        OR: [
          { request: { senderId: userId } },
          { trip: { travelerId: userId } },
        ],
        status: {
          in: ['PENDING', 'ACCEPTED', 'PAYMENT_HELD', 'PICKED_UP', 'IN_TRANSIT'],
        },
      },
    });
  }

  async getTotalEarnings(userId: string): Promise<number> {
    const completedJobs = await this.prisma.job.findMany({
      where: {
        trip: { travelerId: userId },
        status: 'COMPLETED',
      },
      select: {
        travelerPayout: true,
      },
    });

    return completedJobs.reduce((sum, job) => sum + Number(job.travelerPayout), 0);
  }

  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const [activeTrips, activeRequests, activeJobs, totalEarnings] =
      await Promise.all([
        this.getActiveTripsCount(userId),
        this.getActiveRequestsCount(userId),
        this.getActiveJobsCount(userId),
        this.getTotalEarnings(userId),
      ]);

    return {
      activeTrips,
      activeRequests,
      activeJobs,
      totalEarnings,
    };
  }
}
