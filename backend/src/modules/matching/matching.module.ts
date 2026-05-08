// backend/src/modules/matching/matching.module.ts
import { Module } from '@nestjs/common';
import { MatchingService } from './matching.service';
import { MatchingController } from './matching.controller';
import { RecommendationService } from './services/recommendation.service';
import { MatchingRepository } from './repositories/matching.repository';

@Module({
  controllers: [MatchingController],
  providers: [
    MatchingService,
    RecommendationService,
    { provide: 'IMatchingRepository', useClass: MatchingRepository },
  ],
  exports: [MatchingService],
})
export class MatchingModule {}
