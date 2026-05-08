// backend/src/modules/reviews/reviews.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { IReviewRepository } from './interfaces/review-repository.interface';
import { UsersService } from '../users/users.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JobStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(
    @Inject('IReviewRepository')
    private readonly reviewRepository: IReviewRepository,
    private usersService: UsersService,
  ) {}

  async create(userId: string, dto: CreateReviewDto) {
    // Get job details
    const job = await this.reviewRepository.findJobForReview(dto.jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    // Verify job is completed (business logic stays in service)
    if (job.status !== JobStatus.COMPLETED) {
      throw new BadRequestException('Can only review completed jobs');
    }

    // Verify user is participant (business logic stays in service)
    const isTraveler = job.travelerId === userId;
    const isSender = job.senderId === userId;

    if (!isTraveler && !isSender) {
      throw new ForbiddenException('Only job participants can leave reviews');
    }

    // Check if review already exists (business logic stays in service)
    if (job.review) {
      throw new ConflictException('Review already exists for this job');
    }

    // Determine who is being reviewed (business logic stays in service)
    const revieweeId = isTraveler ? job.senderId : job.travelerId;
    const role = isTraveler ? 'traveler' : 'sender';

    // Create review
    const review = await this.reviewRepository.create({
      jobId: dto.jobId,
      reviewerId: userId,
      revieweeId,
      rating: dto.rating,
      comment: dto.comment,
      role,
    });

    // Update reviewee's rating (business logic stays in service)
    await this.usersService.updateRating(revieweeId, dto.rating);

    return review;
  }

  async findByUser(userId: string) {
    return this.reviewRepository.findByUser(userId);
  }

  async findByJob(jobId: string) {
    return this.reviewRepository.findByJob(jobId);
  }
}
