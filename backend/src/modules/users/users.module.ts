// backend/src/modules/users/users.module.ts
import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { DashboardService } from './services/dashboard.service';
import { UserStatsRepository } from './repositories/user-stats.repository';
import { UserActivityRepository } from './repositories/user-activity.repository';
import { UserEarningsRepository } from './repositories/user-earnings.repository';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    DashboardService,
    UserStatsRepository,
    UserActivityRepository,
    UserEarningsRepository,
  ],
  exports: [UsersService],
})
export class UsersModule {}
