import { Module } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { JobRepository } from './repositories/job.repository';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [JobsController],
  providers: [
    JobsService,
    {
      provide: 'IJobRepository',
      useClass: JobRepository,
    },
  ],
  exports: [JobsService],
})
export class JobsModule {}
