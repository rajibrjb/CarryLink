// backend/src/modules/payments/escrow.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import Stripe from 'stripe';

export interface PaymentBreakdown {
  agreedPrice: number;
  platformFee: number;
  travelerPayout: number;
  currency: string;
}

type StripeInstance = InstanceType<typeof Stripe>;

@Injectable()
export class EscrowService {
  private static stripeInstance: StripeInstance;
  private stripe: StripeInstance;
  private readonly PLATFORM_FEE_PERCENT = 0.15; // 15%

  constructor() {
    if (!EscrowService.stripeInstance) {
      EscrowService.stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
        apiVersion: '2026-04-22.dahlia',
      });
    }
    this.stripe = EscrowService.stripeInstance;
  }

  calculateBreakdown(agreedPrice: number, currency: string = 'usd'): PaymentBreakdown {
    if (agreedPrice <= 0) {
      throw new BadRequestException('Price must be greater than zero');
    }

    const platformFee = Math.round(agreedPrice * this.PLATFORM_FEE_PERCENT * 100) / 100;
    const travelerPayout = Math.round((agreedPrice - platformFee) * 100) / 100;

    return {
      agreedPrice,
      platformFee,
      travelerPayout,
      currency: currency.toLowerCase(),
    };
  }

  async createPaymentIntent(breakdown: PaymentBreakdown): Promise<any> {
    const amountInCents = Math.round(breakdown.agreedPrice * 100);

    return this.stripe.paymentIntents.create({
      amount: amountInCents,
      currency: breakdown.currency,
      capture_method: 'manual', // Hold funds in escrow until delivery
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        platform_fee: String(breakdown.platformFee),
      },
    });
  }

  async capturePayment(paymentIntentId: string): Promise<any> {
    return this.stripe.paymentIntents.capture(paymentIntentId);
  }

  async refundPayment(paymentIntentId: string): Promise<any> {
    return this.stripe.refunds.create({
      payment_intent: paymentIntentId,
    });
  }

  async createTransfer(
    amount: number,
    currency: string,
    destinationAccount: string
  ): Promise<any> {
    const amountInCents = Math.round(amount * 100);

    return this.stripe.transfers.create({
      amount: amountInCents,
      currency,
      destination: destinationAccount,
    });
  }
}
