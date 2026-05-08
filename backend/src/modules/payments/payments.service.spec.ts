import { Test } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../../core/database/prisma.service';
import { EscrowService } from './escrow.service';
import { NotFoundException } from '@nestjs/common';
import { JobStatus } from '@prisma/client';

// Mock escrow service
jest.mock('./escrow.service', () => ({
  EscrowService: jest.fn(() => ({
    calculateBreakdown: jest.fn((price: number, currency: string) => ({
      agreedPrice: price,
      platformFee: price * 0.15,
      travelerPayout: price * 0.85,
      currency,
    })),
    createPaymentIntent: jest.fn().mockResolvedValue({
      id: 'pi_test_123',
      client_secret: 'mock_secret',
    }),
    capturePayment: jest.fn().mockResolvedValue({ id: 'pi_captured', status: 'succeeded' }),
    refundPayment: jest.fn().mockResolvedValue({ id: 'ref_123', status: 'refunded' }),
    createTransfer: jest.fn().mockResolvedValue({ id: 'tr_123' }),
  })),
}));

describe('PaymentsService', () => {
  let service: PaymentsService;
  let prisma: jest.Mocked<PrismaService>;
  let escrowService: any;

  const makeJob = (overrides = {}) => ({
    id: 'job1',
    agreedPrice: 100,
    currency: 'USD',
    stripePaymentIntentId: 'pi_existing',
    travelerPayout: 85,
    traveler: { stripeAccountId: 'acct_traveler' },
    ...overrides,
  });

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: {
            job: {
              findUnique: jest.fn(),
              findFirst: jest.fn(),
              update: jest.fn(),
            },
          },
        },
        {
          provide: EscrowService,
          useValue: new (require('./escrow.service').EscrowService)(),
        },
      ],
    }).compile();

    service = module.get(PaymentsService);
    prisma = module.get(PrismaService);
    escrowService = module.get(EscrowService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPaymentIntent', () => {
    it('creates a payment intent for a valid job', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(makeJob({ agreedPrice: 200, currency: 'usd' }));
      (prisma.job.update as jest.Mock).mockResolvedValue(makeJob());

      const result = await service.createPaymentIntent('job1');

      expect(result).toHaveProperty('clientSecret');
      expect(result).toHaveProperty('paymentIntentId', 'pi_test_123');
      expect(result).toHaveProperty('breakdown');
      expect(escrowService.createPaymentIntent).toHaveBeenCalled();
      expect(prisma.job.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ stripePaymentIntentId: 'pi_test_123' }),
        })
      );
    });

    it('throws NotFoundException when job does not exist', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.createPaymentIntent('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.createPaymentIntent('nonexistent')).rejects.toThrow('Job not found');
    });

    it('calculates breakdown for the job price', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(makeJob({ agreedPrice: 50, currency: 'eur' }));

      await service.createPaymentIntent('job1');

      expect(escrowService.calculateBreakdown).toHaveBeenCalledWith(50, 'eur');
    });
  });

  describe('handleWebhook', () => {
    it('handles payment_intent.succeeded event', async () => {
      const event = {
        type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_test_123' } },
      };

      // Simulate that the webhook's handlePaymentSucceeded finds the job
      (prisma.job.findFirst as jest.Mock).mockResolvedValue(makeJob());

      const result = await service.handleWebhook(event);

      expect(result).toEqual({ received: true });
      expect(prisma.job.update).toHaveBeenCalled();
    });

    it('handles payment_intent.payment_failed event', async () => {
      const event = {
        type: 'payment_intent.payment_failed',
        data: { object: { id: 'pi_failed' } },
      };

      (prisma.job.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await service.handleWebhook(event);

      expect(result).toEqual({ received: true });
    });

    it('handles payment_intent.canceled event', async () => {
      const event = {
        type: 'payment_intent.canceled',
        data: { object: { id: 'pi_canceled' } },
      };

      const result = await service.handleWebhook(event);

      expect(result).toEqual({ received: true });
    });

    it('logs for unhandled event types', async () => {
      const originalLog = console.log;
      console.log = jest.fn();
      const event = {
        type: 'charge.refunded',
        data: { object: { id: 'ch_123' } },
      };

      const result = await service.handleWebhook(event);

      expect(result).toEqual({ received: true });
      expect(console.log).toHaveBeenCalledWith('Unhandled event type: charge.refunded');
      console.log = originalLog;
    });
  });

  describe('capturePayment', () => {
    it('captures payment for a job with a valid payment intent', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(makeJob());

      const result = await service.capturePayment('job1');

      expect(result.id).toBe('pi_captured');
      expect(escrowService.capturePayment).toHaveBeenCalledWith('pi_existing');
    });

    it('throws NotFoundException when payment intent is missing', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue({
        ...makeJob(),
        stripePaymentIntentId: null,
      });

      await expect(service.capturePayment('job1')).rejects.toThrow(NotFoundException);
      await expect(service.capturePayment('job1')).rejects.toThrow('Job or payment intent not found');
    });
  });

  describe('refundPayment', () => {
    it('refunds payment for a job with a valid payment intent', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(makeJob());

      const result = await service.refundPayment('job1');

      expect(result.id).toBe('ref_123');
      expect(escrowService.refundPayment).toHaveBeenCalledWith('pi_existing');
    });

    it('throws NotFoundException when payment intent is missing', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue({
        ...makeJob(),
        stripePaymentIntentId: null,
      });

      await expect(service.refundPayment('job1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('transferToTraveler', () => {
    it('creates Stripe transfer when traveler has Stripe account', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(
        makeJob({ travelerPayout: 85, currency: 'usd', traveler: { stripeAccountId: 'acct_traveler' } })
      );
      (prisma.job.update as jest.Mock).mockResolvedValue(makeJob());

      const result = await service.transferToTraveler('job1');

      expect(result.id).toBe('tr_123');
      expect(escrowService.createTransfer).toHaveBeenCalledWith(85, 'usd', 'acct_traveler');
      expect(prisma.job.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ stripeTransferId: 'tr_123' }),
        })
      );
    });

    it('returns null when traveler has no Stripe account', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(
        makeJob({ traveler: { stripeAccountId: null } })
      );

      const result = await service.transferToTraveler('job1');

      expect(result).toBeNull();
    });

    it('throws NotFoundException when job does not exist', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.transferToTraveler('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.transferToTraveler('nonexistent')).rejects.toThrow('Job not found');
    });
  });
});
