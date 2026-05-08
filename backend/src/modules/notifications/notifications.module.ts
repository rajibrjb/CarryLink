// backend/src/modules/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { EmailQueueService } from './email-queue.service';
import { EmailProcessor } from './email.processor';
import { NotificationRepository } from './repositories/notification.repository';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email',
    }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'development-jwt-secret',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsGateway,
    EmailQueueService,
    EmailProcessor,
    { provide: 'INotificationRepository', useClass: NotificationRepository },
  ],
  exports: [NotificationsService, NotificationsGateway],
})
export class NotificationsModule {}
