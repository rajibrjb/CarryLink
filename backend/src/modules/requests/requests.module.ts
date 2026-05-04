import { Module } from '@nestjs/common';
import { RequestsService } from './requests.service';
import { RequestsController } from './requests.controller';
import { RequestRepository } from './repositories/request.repository';
import { MatchingModule } from '../matching/matching.module';

@Module({
  imports: [MatchingModule],
  controllers: [RequestsController],
  providers: [
    RequestsService,
    {
      provide: 'IRequestRepository',
      useClass: RequestRepository,
    },
  ],
  exports: [RequestsService],
})
export class RequestsModule {}
