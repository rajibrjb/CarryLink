// backend/src/modules/payments/dto/webhook.dto.ts
export interface StripeWebhookDto {
  type: string;
  data: {
    object: any;
  };
}
