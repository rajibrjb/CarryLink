// backend/src/modules/notifications/notifications.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { EmailQueueService } from './email-queue.service';
import { NotificationsGateway } from './notifications.gateway';
import { ConfigService } from '@nestjs/config';
import { jobCreatedTemplate } from './templates/job-created.template';
import { jobAcceptedTemplate } from './templates/job-accepted.template';
import { jobPaidTemplate } from './templates/job-paid.template';
import { jobPickedUpTemplate } from './templates/job-picked-up.template';
import { jobInTransitTemplate } from './templates/job-in-transit.template';
import { jobDeliveredTemplate } from './templates/job-delivered.template';
import { jobCompletedTemplate } from './templates/job-completed.template';
import { jobDisputedTemplate } from './templates/job-disputed.template';
import { jobRejectedTemplate } from './templates/job-rejected.template';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly frontendUrl: string;

  constructor(
    private prisma: PrismaService,
    private emailQueue: EmailQueueService,
    private notificationsGateway: NotificationsGateway,
    private configService: ConfigService,
  ) {
    this.frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
  }

  async create(
    userId: string,
    type: string,
    title: string,
    body?: string,
    data?: any,
  ) {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        data,
      },
    });

    // Emit real-time notification via WebSocket
    this.notificationsGateway.emitNotificationToUser(userId, notification);

    return notification;
  }

  async findUserNotifications(userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        ...(unreadOnly && { readAt: null }),
      },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit to recent 50
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId, // Ensure user owns notification
      },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    });
  }

  // Helper methods for job state transition notifications
  async notifyJobCreated(job: any) {
    const { id, senderId, agreedPrice, currency, request, trip, sender, traveler } = job;

    // Create in-app notification for sender
    await this.create(
      senderId,
      'job_created',
      'New Job Offer!',
      `${traveler.fullName} created a job offer for your request.`,
      { jobId: id, requestId: request.id },
    );

    // Send email to sender
    const emailData = jobCreatedTemplate({
      senderName: sender.fullName,
      travelerName: traveler.fullName,
      itemDescription: request.itemDescription,
      fromCity: trip.fromCity,
      toCity: trip.toCity,
      agreedPrice,
      currency,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobCreatedEmail(
      sender.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyJobAccepted(job: any) {
    const { id, travelerId, agreedPrice, currency, request, sender, traveler } = job;

    // Create in-app notification for traveler
    await this.create(
      travelerId,
      'job_accepted',
      'Job Accepted!',
      `${sender.fullName} accepted your job offer!`,
      { jobId: id },
    );

    // Send email to traveler
    const emailData = jobAcceptedTemplate({
      travelerName: traveler.fullName,
      senderName: sender.fullName,
      itemDescription: request.itemDescription,
      agreedPrice,
      currency,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobAcceptedEmail(
      traveler.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyPaymentReceived(job: any) {
    const { id, travelerId, agreedPrice, travelerPayout, currency, request, trip, sender, traveler } = job;

    // Create in-app notification for traveler
    await this.create(
      travelerId,
      'payment_received',
      'Payment Received',
      `${sender.fullName} paid for the delivery. You can now proceed with pickup.`,
      { jobId: id },
    );

    // Send email to traveler
    const emailData = jobPaidTemplate({
      travelerName: traveler.fullName,
      senderName: sender.fullName,
      itemDescription: request.itemDescription,
      agreedPrice,
      travelerPayout,
      currency,
      pickupLocation: request.pickupAddress,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobPaidEmail(
      traveler.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyItemPickedUp(job: any) {
    const { id, senderId, request, sender, traveler } = job;

    // Create in-app notification for sender
    await this.create(
      senderId,
      'item_picked_up',
      'Item Picked Up',
      `${traveler.fullName} has picked up your item and uploaded a photo.`,
      { jobId: id },
    );

    // Send email to sender
    const emailData = jobPickedUpTemplate({
      senderName: sender.fullName,
      travelerName: traveler.fullName,
      itemDescription: request.itemDescription,
      pickupLocation: request.pickupAddress,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobPickedUpEmail(
      sender.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyInTransit(job: any) {
    const { id, senderId, request, sender, traveler } = job;

    // Create in-app notification for sender
    await this.create(
      senderId,
      'item_in_transit',
      'Item In Transit',
      `${traveler.fullName} has marked your item as in transit.`,
      { jobId: id },
    );

    // Send email to sender
    const emailData = jobInTransitTemplate({
      senderName: sender.fullName,
      travelerName: traveler.fullName,
      itemDescription: request.itemDescription,
      deliveryLocation: request.deliveryAddress,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobInTransitEmail(
      sender.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyItemDelivered(job: any) {
    const { id, senderId, request, sender, traveler } = job;

    // Create in-app notification for sender
    await this.create(
      senderId,
      'item_delivered',
      'Item Delivered!',
      `${traveler.fullName} has delivered your item. Please confirm receipt.`,
      { jobId: id },
    );

    // Send email to sender
    const emailData = jobDeliveredTemplate({
      senderName: sender.fullName,
      travelerName: traveler.fullName,
      itemDescription: request.itemDescription,
      deliveryLocation: request.deliveryAddress,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobDeliveredEmail(
      sender.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyJobCompleted(job: any) {
    const { id, travelerId, travelerPayout, currency, request, sender, traveler } = job;

    // Create in-app notification for traveler
    await this.create(
      travelerId,
      'job_completed',
      'Job Completed!',
      `${sender.fullName} confirmed delivery. Funds have been released to you.`,
      { jobId: id },
    );

    // Send email to traveler
    const emailData = jobCompletedTemplate({
      travelerName: traveler.fullName,
      senderName: sender.fullName,
      itemDescription: request.itemDescription,
      travelerPayout,
      currency,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobCompletedEmail(
      traveler.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyDispute(job: any, initiatorId: string, reason: string) {
    const { id, travelerId, senderId, request, sender, traveler } = job;

    const recipientId = initiatorId === travelerId ? senderId : travelerId;
    const initiatorName = initiatorId === travelerId ? traveler.fullName : sender.fullName;
    const recipientName = recipientId === travelerId ? traveler.fullName : sender.fullName;
    const recipientEmail = recipientId === travelerId ? traveler.email : sender.email;

    // Create in-app notification
    await this.create(
      recipientId,
      'dispute_opened',
      'Dispute Opened',
      `${initiatorName} has opened a dispute for this job.`,
      { jobId: id },
    );

    // Send email
    const emailData = jobDisputedTemplate({
      recipientName,
      initiatorName,
      itemDescription: request.itemDescription,
      disputeReason: reason,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobDisputedEmail(
      recipientEmail,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }

  async notifyJobRejected(job: any, reason?: string) {
    const { id, travelerId, request, sender, traveler } = job;

    // Create in-app notification for traveler
    await this.create(
      travelerId,
      'job_rejected',
      'Job Offer Declined',
      `${sender.fullName} declined your job offer.`,
      { jobId: id },
    );

    // Send email to traveler
    const emailData = jobRejectedTemplate({
      travelerName: traveler.fullName,
      senderName: sender.fullName,
      itemDescription: request.itemDescription,
      reason,
      jobId: id,
      frontendUrl: this.frontendUrl,
    });

    await this.emailQueue.queueJobRejectedEmail(
      traveler.email,
      emailData.subject,
      emailData.html,
      emailData.text,
    );
  }
}
