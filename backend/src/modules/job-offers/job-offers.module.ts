import { Module } from '@nestjs/common';
import { JobOffersService } from './job-offers.service';
import { JobOffersController } from './job-offers.controller';
import { JobOfferRepository } from './repositories/job-offer.repository';
import { NotificationsModule } from '../notifications/notifications.module';
import { JobsModule } from '../jobs/jobs.module';

@Module({
  imports: [NotificationsModule, JobsModule],
  controllers: [JobOffersController],
  providers: [
    JobOffersService,
    { provide: 'IJobOfferRepository', useClass: JobOfferRepository },
  ],
  exports: [JobOffersService],
})
export class JobOffersModule {}
