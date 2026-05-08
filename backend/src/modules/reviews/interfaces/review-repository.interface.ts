import { Review, Job } from '@prisma/client';

/**
 * Job with review relation for validation
 */
export type JobForReview = Job & {
  review: Review | null;
};

/**
 * Review with related user information
 */
export type ReviewWithUsers = Review & {
  reviewer: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  reviewee: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
};

/**
 * Review with reviewer and job information
 */
export type ReviewWithDetails = Review & {
  reviewer: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  job: {
    id: string;
    createdAt: Date;
  };
};

/**
 * Repository interface for review data access
 */
export interface IReviewRepository {
  /**
   * Find job by ID with review relation
   */
  findJobForReview(jobId: string): Promise<JobForReview | null>;

  /**
   * Create a review
   */
  create(data: {
    jobId: string;
    reviewerId: string;
    revieweeId: string;
    rating: number;
    comment: string | null;
    role: string;
  }): Promise<ReviewWithUsers>;

  /**
   * Find all reviews for a user (as reviewee)
   */
  findByUser(userId: string): Promise<ReviewWithDetails[]>;

  /**
   * Find review for a specific job
   */
  findByJob(jobId: string): Promise<ReviewWithUsers | null>;
}
