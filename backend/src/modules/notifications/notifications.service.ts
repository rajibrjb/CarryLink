// backend/src/modules/notifications/notifications.service.ts
import { Injectable, Logger, Inject } from '@nestjs/common';
import { INotificationRepository } from './interfaces/notification-repository.interface';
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
    @Inject('INotificationRepository')
    private readonly notificationRepository: INotificationRepository,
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
    const notification = await this.notificationRepository.create({
      userId,
      type,
      title,
      body,
      data,
    });

    // Emit real-time notification via WebSocket (business logic stays in service)
    this.notificationsGateway.emitNotificationToUser(userId, notification);

    return notification;
  }

  async findUserNotifications(userId: string, unreadOnly = false) {
    return this.notificationRepository.findByUser(userId, unreadOnly);
  }

  async markAsRead(notificationId: string, userId: string) {
    return this.notificationRepository.markAsRead(notificationId, userId);
  }

  async markAllAsRead(userId: string) {
    return this.notificationRepository.markAllAsRead(userId);
  }

  async getUnreadCount(userId: string) {
    return this.notificationRepository.getUnreadCount(userId);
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

  // Job Offer Notifications
  async notifyJobOfferCreated(offer: any) {
    const { id, recipientId, initiator, recipient, proposedPrice, currency, request, trip } = offer;

    // Create in-app notification for recipient
    await this.create(
      recipientId,
      'job_offer_created',
      'New Job Offer!',
      `${initiator.fullName} created a job offer for you.`,
      { jobOfferId: id },
    );

    // TODO: Send email notification
  }

  async notifyJobOfferAccepted(offer: any) {
    const { id, initiatorId, initiator, recipient, proposedPrice, currency } = offer;

    // Create in-app notification for initiator
    await this.create(
      initiatorId,
      'job_offer_accepted',
      'Job Offer Accepted!',
      `${recipient.fullName} accepted your job offer!`,
      { jobOfferId: id },
    );

    // TODO: Send email notification
  }

  async notifyJobOfferRejected(offer: any, message?: string) {
    const { id, initiatorId, initiator, recipient } = offer;

    // Create in-app notification for initiator
    await this.create(
      initiatorId,
      'job_offer_rejected',
      'Job Offer Declined',
      `${recipient.fullName} declined your job offer.`,
      { jobOfferId: id },
    );

    // TODO: Send email notification
  }

  async notifyJobOfferAutoRejected(offer: any) {
    const { id, initiatorId, initiator, recipient } = offer;

    // Create in-app notification for initiator
    await this.create(
      initiatorId,
      'job_offer_auto_rejected',
      'Job Offer Expired',
      `Your job offer was automatically rejected because another offer was accepted.`,
      { jobOfferId: id },
    );

    // TODO: Send email notification
  }

  async notifyJobOfferWithdrawn(offer: any) {
    const { id, recipientId, initiator, recipient } = offer;

    // Create in-app notification for recipient
    await this.create(
      recipientId,
      'job_offer_withdrawn',
      'Job Offer Withdrawn',
      `${initiator.fullName} withdrew their job offer.`,
      { jobOfferId: id },
    );

    // TODO: Send email notification
  }

  async notifyJobOfferExpired(offer: any) {
    const { id, initiatorId, recipientId, initiator, recipient } = offer;

    // Notify both parties
    await Promise.all([
      this.create(
        initiatorId,
        'job_offer_expired',
        'Job Offer Expired',
        `Your job offer to ${recipient.fullName} has expired.`,
        { jobOfferId: id },
      ),
      this.create(
        recipientId,
        'job_offer_expired',
        'Job Offer Expired',
        `The job offer from ${initiator.fullName} has expired.`,
        { jobOfferId: id },
      ),
    ]);

    // TODO: Send email notifications to both parties
  }
}
