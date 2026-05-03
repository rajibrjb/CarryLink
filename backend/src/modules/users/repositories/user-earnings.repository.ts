import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

export interface EarningsDataPoint {
  label: string;
  value: number;
}

export type EarningsPeriod = 'week' | 'month' | 'year';

@Injectable()
export class UserEarningsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getEarningsData(userId: string, period: EarningsPeriod): Promise<EarningsDataPoint[]> {
    const startDate = this.getStartDate(period);
    const jobs = await this.getCompletedJobs(userId, startDate);
    return this.groupByPeriod(jobs, period);
  }

  private getStartDate(period: EarningsPeriod): Date {
    const now = new Date();
    const startDate = new Date();

    if (period === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(now.getMonth() - 1);
    } else {
      startDate.setFullYear(now.getFullYear() - 1);
    }

    return startDate;
  }

  private async getCompletedJobs(userId: string, startDate: Date) {
    return this.prisma.job.findMany({
      where: {
        trip: { travelerId: userId },
        status: 'COMPLETED',
        updatedAt: {
          gte: startDate,
        },
      },
      select: {
        travelerPayout: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'asc' },
    });
  }

  private groupByPeriod(jobs: any[], period: EarningsPeriod): EarningsDataPoint[] {
    const grouped = jobs.reduce((acc, job) => {
      const key = this.getPeriodKey(new Date(job.updatedAt), period);

      if (!acc[key]) {
        acc[key] = 0;
      }
      acc[key] += Number(job.travelerPayout);
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(grouped).map(([label, value]): EarningsDataPoint => ({
      label,
      value: value as number,
    }));
  }

  private getPeriodKey(date: Date, period: EarningsPeriod): string {
    if (period === 'week') {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (period === 'month') {
      const weekNum = Math.floor((date.getDate() - 1) / 7) + 1;
      return `Week ${weekNum}`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short' });
    }
  }
}
