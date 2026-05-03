import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

export interface Activity {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
  variant: 'default' | 'success' | 'warning' | 'error';
}

@Injectable()
export class UserActivityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getRecentActivities(userId: string, limit: number = 10): Promise<Activity[]> {
    const jobs = await this.prisma.job.findMany({
      where: {
        OR: [
          { request: { senderId: userId } },
          { trip: { travelerId: userId } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      include: {
        request: {
          select: {
            itemTitle: true,
            sender: { select: { fullName: true } },
          },
        },
        trip: {
          select: {
            traveler: { select: { fullName: true } },
          },
        },
      },
    });

    return jobs.map(job => this.mapJobToActivity(job));
  }

  private mapJobToActivity(job: any): Activity {
    return {
      id: job.id,
      title: this.getActivityTitle(job.status),
      description: `${job.request.itemTitle} - ${this.formatStatus(job.status)}`,
      timestamp: job.updatedAt,
      variant: this.getActivityVariant(job.status),
    };
  }

  private getActivityTitle(status: string): string {
    const statusMap: Record<string, string> = {
      PENDING: 'New Job Request',
      ACCEPTED: 'Job Accepted',
      PAYMENT_HELD: 'Payment Secured',
      PICKED_UP: 'Item Picked Up',
      IN_TRANSIT: 'In Transit',
      DELIVERED: 'Item Delivered',
      COMPLETED: 'Job Completed',
      CANCELLED: 'Job Cancelled',
      DISPUTED: 'Dispute Opened',
    };
    return statusMap[status] || 'Job Update';
  }

  private formatStatus(status: string): string {
    return status.toLowerCase().replace(/_/g, ' ');
  }

  private getActivityVariant(status: string): 'default' | 'success' | 'warning' | 'error' {
    if (status === 'COMPLETED') return 'success';
    if (status === 'CANCELLED' || status === 'DISPUTED') return 'error';
    if (status === 'IN_TRANSIT' || status === 'DELIVERED') return 'warning';
    return 'default';
  }
}
