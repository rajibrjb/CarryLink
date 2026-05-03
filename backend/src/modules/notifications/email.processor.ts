// backend/src/modules/notifications/email.processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import * as sgMail from '@sendgrid/mail';
import * as nodemailer from 'nodemailer';
import { EmailJobData } from './email-queue.service';

@Processor('email')
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);
  private smtpTransporter: nodemailer.Transporter;

  constructor() {
    const useMailpit = process.env.USE_MAILPIT === 'true' || process.env.NODE_ENV === 'development';

    if (useMailpit) {
      // Use Mailpit for local development
      this.smtpTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: parseInt(process.env.SMTP_PORT || '1025'),
        secure: false,
        ignoreTLS: true,
        auth: process.env.SMTP_USER ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        } : undefined,
      });
      this.logger.log(`Mailpit SMTP configured at ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
    } else {
      // Use SendGrid for production
      const apiKey = process.env.SENDGRID_API_KEY;
      if (apiKey && apiKey !== 'SG.your_api_key_here' && apiKey !== 'SG.mock_key') {
        sgMail.setApiKey(apiKey);
        this.logger.log('SendGrid initialized');
      } else {
        this.logger.warn('SendGrid API key not configured - emails will be mocked');
      }
    }
  }

  @Process('send-email')
  async handleSendEmail(job: Job<EmailJobData>) {
    const { to, subject, html, text, templateType } = job.data;

    try {
      const useMailpit = process.env.USE_MAILPIT === 'true' || process.env.NODE_ENV === 'development';
      const fromEmail = process.env.SMTP_FROM || process.env.SENDGRID_FROM_EMAIL || 'noreply@carryspace.com';

      if (useMailpit && this.smtpTransporter) {
        // Send via Mailpit (SMTP)
        await this.smtpTransporter.sendMail({
          from: fromEmail,
          to,
          subject,
          html,
          text,
        });

        this.logger.log(
          `Email sent to Mailpit: ${to} - Template: ${templateType}`,
        );

        return { sent: true, via: 'mailpit' };
      } else {
        const apiKey = process.env.SENDGRID_API_KEY;

        // Check if SendGrid is properly configured
        if (!apiKey || apiKey === 'SG.your_api_key_here' || apiKey === 'SG.mock_key') {
          // Mock email
          this.logger.log(
            `[MOCK EMAIL] To: ${to}, Subject: ${subject}, Template: ${templateType}`,
          );
          return { sent: true, mock: true };
        }

        // Send real email via SendGrid
        await sgMail.send({
          to,
          from: fromEmail,
          subject,
          html,
          text,
        });

        this.logger.log(
          `Email sent via SendGrid to ${to} - Template: ${templateType}`,
        );

        return { sent: true, via: 'sendgrid' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to send email to ${to} - Template: ${templateType}: ${errorMessage}`,
        errorStack,
      );
      throw error; // Will trigger retry
    }
  }
}
