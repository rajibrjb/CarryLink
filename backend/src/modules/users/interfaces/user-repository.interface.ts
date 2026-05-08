import { User } from '@prisma/client';

/**
 * User profile type returned by most queries
 * Excludes sensitive fields like password
 */
export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  kycStatus: string;
  rating: number;
  totalReviews: number;
  createdAt: Date;
};

/**
 * User rating data for calculating averages
 */
export type UserRatingData = {
  rating: number;
  totalReviews: number;
};

/**
 * Repository interface for user data access
 * Provides methods for user queries and updates
 */
export interface IUserRepository {
  /**
   * Find a user by ID, returning public profile fields
   */
  findOne(id: string): Promise<UserProfile | null>;

  /**
   * Update user profile fields
   */
  updateProfile(
    userId: string,
    data: { fullName?: string; bio?: string; avatarUrl?: string },
  ): Promise<UserProfile>;

  /**
   * Find user's rating data for calculation
   */
  findForRatingUpdate(userId: string): Promise<UserRatingData | null>;

  /**
   * Update user's rating and review count
   */
  updateRating(
    userId: string,
    rating: number,
    totalReviews: number,
  ): Promise<User>;

  /**
   * Find user by email (used by auth module)
   */
  findByEmail(email: string): Promise<User | null>;

  /**
   * Create a new user (used by auth module)
   */
  create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    phone?: string;
  }): Promise<User>;

  /**
   * Find user for validation (includes password hash)
   */
  findForValidation(email: string): Promise<(User & { passwordHash: string }) | null>;

  /**
   * Update user's KYC status and provider reference
   */
  updateKYCStatus(
    userId: string,
    kycProviderRef: string,
  ): Promise<UserProfile>;
}
