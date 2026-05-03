// backend/src/modules/payments/payments.controller.ts
import {
  Controller,
  Post,
  Body,
  Headers,
  RawBodyRequest,
  Req,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('webhooks/stripe')
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string,
    @Body() event: any,
  ) {
    // In production, verify signature:
    // const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    // const event = stripe.webhooks.constructEvent(req.rawBody, signature, webhookSecret);

    // For mock/development, just process the event directly
    this.logger.log(`Webhook received: ${event.type}`);

    try {
      return await this.paymentsService.handleWebhook(event);
    } catch (error) {
      this.logger.error('Webhook processing error:', error);
      throw new BadRequestException('Webhook processing failed');
    }
  }
}
