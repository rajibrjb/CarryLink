// backend/src/modules/payments/payments.service.ts
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { EscrowService } from './escrow.service';
import { JobStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private escrowService: EscrowService,
  ) {}

  async createPaymentIntent(jobId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    // Calculate payment breakdown
    const breakdown = this.escrowService.calculateBreakdown(
      job.agreedPrice,
      job.currency.toLowerCase(),
    );

    // Create Stripe payment intent (using mock for now)
    const paymentIntent = await this.escrowService.createPaymentIntent(breakdown);

    // Update job with payment intent ID
    await this.prisma.job.update({
      where: { id: jobId },
      data: { stripePaymentIntentId: paymentIntent.id },
    });

    return {
      clientSecret: paymentIntent.client_secret || 'mock_client_secret',
      paymentIntentId: paymentIntent.id,
      breakdown,
    };
  }

  async handleWebhook(event: any) {
    this.logger.log(`Received webhook: ${event.type}`);

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSucceeded(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;
      case 'payment_intent.canceled':
        await this.handlePaymentCanceled(event.data.object);
        break;
      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  private async handlePaymentSucceeded(paymentIntent: any) {
    const job = await this.prisma.job.findFirst({
      where: { stripePaymentIntentId: paymentIntent.id },
    });

    if (!job) {
      this.logger.warn(`No job found for payment intent: ${paymentIntent.id}`);
      return;
    }

    // Update job status to PAYMENT_HELD
    await this.prisma.job.update({
      where: { id: job.id },
      data: { status: JobStatus.PAYMENT_HELD },
    });

    this.logger.log(`Payment succeeded for job ${job.id}`);
  }

  private async handlePaymentFailed(paymentIntent: any) {
    const job = await this.prisma.job.findFirst({
      where: { stripePaymentIntentId: paymentIntent.id },
    });

    if (!job) {
      this.logger.warn(`No job found for payment intent: ${paymentIntent.id}`);
      return;
    }

    this.logger.error(`Payment failed for job ${job.id}`);
    // Could update job status or notify users
  }

  private async handlePaymentCanceled(paymentIntent: any) {
    this.logger.log(`Payment canceled: ${paymentIntent.id}`);
  }

  async capturePayment(jobId: string): Promise<any> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job || !job.stripePaymentIntentId) {
      throw new NotFoundException('Job or payment intent not found');
    }

    // Capture payment from escrow
    const captured = await this.escrowService.capturePayment(job.stripePaymentIntentId);

    this.logger.log(`Payment captured for job ${jobId}: ${captured.id}`);

    return captured;
  }

  async refundPayment(jobId: string): Promise<any> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job || !job.stripePaymentIntentId) {
      throw new NotFoundException('Job or payment intent not found');
    }

    // Refund payment
    const refund = await this.escrowService.refundPayment(job.stripePaymentIntentId);

    this.logger.log(`Payment refunded for job ${jobId}: ${refund.id}`);

    return refund;
  }

  async transferToTraveler(jobId: string): Promise<any> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: {
        traveler: true,
      },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    // Transfer funds to traveler (mock for now - requires Stripe Connect)
    if (job.traveler.stripeAccountId) {
      const transfer = await this.escrowService.createTransfer(
        job.travelerPayout,
        job.currency.toLowerCase(),
        job.traveler.stripeAccountId,
      );

      await this.prisma.job.update({
        where: { id: jobId },
        data: { stripeTransferId: transfer.id },
      });

      this.logger.log(`Transfer created for job ${jobId}: ${transfer.id}`);

      return transfer;
    }

    this.logger.warn(`Traveler ${job.travelerId} has no Stripe account`);
    return null;
  }
}
