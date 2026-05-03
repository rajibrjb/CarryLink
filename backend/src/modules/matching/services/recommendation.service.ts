import { Injectable } from '@nestjs/common';
import { MatchingRepository, RecommendedMatch } from '../repositories/matching.repository';

@Injectable()
export class RecommendationService {
  constructor(private readonly matchingRepository: MatchingRepository) {}

  async getRecommendations(userId: string, limit: number = 5): Promise<RecommendedMatch[]> {
    return this.matchingRepository.findRecommendationsForUser(userId, limit);
  }
}
