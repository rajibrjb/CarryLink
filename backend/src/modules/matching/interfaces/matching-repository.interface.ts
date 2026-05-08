/**
 * Recommended match type
 */
export interface RecommendedMatch {
  id: string;
  title: string;
  description: string;
  score: number;
  avatar?: string;
  userName: string;
  location: string;
  price?: number;
}

/**
 * Repository interface for matching data access
 */
export interface IMatchingRepository {
  /**
   * Find recommended matches for a user
   */
  findRecommendationsForUser(userId: string, limit?: number): Promise<RecommendedMatch[]>;
}
