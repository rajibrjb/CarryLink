// backend/src/modules/notifications/email-queue.service.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

export interface EmailJobData {
  to: string;
  subject: string;
  html: string;
  text: string;
  templateType: string;
}

@Injectable()
export class EmailQueueService {
  constructor(
    @InjectQueue('email') private emailQueue: Queue,
  ) {}

  async queueEmail(data: EmailJobData) {
    return this.emailQueue.add('send-email', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }

  async queueJobCreatedEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-created' });
  }

  async queueJobAcceptedEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-accepted' });
  }

  async queueJobPaidEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-paid' });
  }

  async queueJobPickedUpEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-picked-up' });
  }

  async queueJobInTransitEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-in-transit' });
  }

  async queueJobDeliveredEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-delivered' });
  }

  async queueJobCompletedEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-completed' });
  }

  async queueJobDisputedEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-disputed' });
  }

  async queueJobRejectedEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ) {
    return this.queueEmail({ to, subject, html, text, templateType: 'job-rejected' });
  }
}
