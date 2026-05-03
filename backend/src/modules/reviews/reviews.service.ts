// backend/src/modules/reviews/reviews.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { UsersService } from '../users/users.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JobStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}

  async create(userId: string, dto: CreateReviewDto) {
    // Get job details
    const job = await this.prisma.job.findUnique({
      where: { id: dto.jobId },
      include: {
        review: true,
      },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    // Verify job is completed
    if (job.status !== JobStatus.COMPLETED) {
      throw new BadRequestException('Can only review completed jobs');
    }

    // Verify user is participant
    const isTraveler = job.travelerId === userId;
    const isSender = job.senderId === userId;

    if (!isTraveler && !isSender) {
      throw new ForbiddenException('Only job participants can leave reviews');
    }

    // Check if review already exists
    if (job.review) {
      throw new ConflictException('Review already exists for this job');
    }

    // Determine who is being reviewed
    const revieweeId = isTraveler ? job.senderId : job.travelerId;
    const role = isTraveler ? 'traveler' : 'sender';

    // Create review
    const review = await this.prisma.review.create({
      data: {
        jobId: dto.jobId,
        reviewerId: userId,
        revieweeId,
        rating: dto.rating,
        comment: dto.comment,
        role,
      },
      include: {
        reviewer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        reviewee: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Update reviewee's rating
    await this.usersService.updateRating(revieweeId, dto.rating);

    return review;
  }

  async findByUser(userId: string) {
    return this.prisma.review.findMany({
      where: { revieweeId: userId },
      include: {
        reviewer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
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

  async findByJob(jobId: string) {
    return this.prisma.review.findUnique({
      where: { jobId },
      include: {
        reviewer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        reviewee: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }
}
