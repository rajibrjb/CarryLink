import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  IReviewRepository,
  JobForReview,
  ReviewWithUsers,
  ReviewWithDetails,
} from '../interfaces/review-repository.interface';

const USER_SELECT = {
  id: true,
  fullName: true,
  avatarUrl: true,
};

@Injectable()
export class ReviewRepository implements IReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findJobForReview(jobId: string): Promise<JobForReview | null> {
    return this.prisma.job.findUnique({
      where: { id: jobId },
      include: {
        review: true,
      },
    });
  }

  async create(data: {
    jobId: string;
    reviewerId: string;
    revieweeId: string;
    rating: number;
    comment: string | null;
    role: string;
  }): Promise<ReviewWithUsers> {
    return this.prisma.review.create({
      data,
      include: {
        reviewer: {
          select: USER_SELECT,
        },
        reviewee: {
          select: USER_SELECT,
        },
      },
    });
  }

  async findByUser(userId: string): Promise<ReviewWithDetails[]> {
    return this.prisma.review.findMany({
      where: { revieweeId: userId },
      include: {
        reviewer: {
          select: USER_SELECT,
        },
        job: {
          select: {
            id: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByJob(jobId: string): Promise<ReviewWithUsers | null> {
    return this.prisma.review.findUnique({
      where: { jobId },
      include: {
        reviewer: {
          select: USER_SELECT,
        },
        reviewee: {
          select: USER_SELECT,
        },
      },
    });
  }
}
