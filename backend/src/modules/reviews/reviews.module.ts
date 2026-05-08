// backend/src/modules/reviews/reviews.module.ts
import { Module } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { UsersModule } from '../users/users.module';
import { ReviewRepository } from './repositories/review.repository';

@Module({
  imports: [UsersModule],
  controllers: [ReviewsController],
  providers: [
    ReviewsService,
    { provide: 'IReviewRepository', useClass: ReviewRepository },
  ],
  exports: [ReviewsService],
})
export class ReviewsModule {}
