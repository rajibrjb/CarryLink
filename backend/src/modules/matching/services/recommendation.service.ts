import { Injectable, Inject } from '@nestjs/common';
import { IMatchingRepository, RecommendedMatch } from '../interfaces/matching-repository.interface';

@Injectable()
export class RecommendationService {
  constructor(
    @Inject('IMatchingRepository')
    private readonly matchingRepository: IMatchingRepository,
  ) {}

  async getRecommendations(userId: string, limit: number = 5): Promise<RecommendedMatch[]> {
    return this.matchingRepository.findRecommendationsForUser(userId, limit);
  }
}
