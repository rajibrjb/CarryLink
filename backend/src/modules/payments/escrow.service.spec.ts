import { EscrowService } from './escrow.service';
import { BadRequestException } from '@nestjs/common';

// Mock Stripe
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    paymentIntents: {
      create:  jest.fn().mockResolvedValue({ id: 'pi_test', status: 'requires_payment_method' }),
      capture: jest.fn().mockResolvedValue({ id: 'pi_test', status: 'succeeded' }),
    },
    refunds:  { create: jest.fn().mockResolvedValue({ id: 'ref_test' }) },
    transfers:{ create: jest.fn().mockResolvedValue({ id: 'tr_test'  }) },
  }));
});

describe('EscrowService', () => {
  let service: EscrowService;

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
    service = new EscrowService();
  });

  describe('calculateBreakdown()', () => {
    it('calculates 15% platform fee correctly', () => {
      const b = service.calculateBreakdown(100);
      expect(b.platformFee).toBe(15);
      expect(b.travelerPayout).toBe(85);
      expect(b.agreedPrice).toBe(100);
    });

    it('rounds to 2 decimal places', () => {
      const b = service.calculateBreakdown(33.33);
      expect(b.platformFee).toBe(5);
      expect(b.travelerPayout).toBe(28.33);
    });

    it('platform fee + traveler payout always equals agreed price', () => {
      [10, 25.50, 99.99, 200, 1000].forEach(price => {
        const b = service.calculateBreakdown(price);
        expect(Math.round((b.platformFee + b.travelerPayout) * 100) / 100).toBe(price);
      });
    });

    it('throws BadRequestException for zero price', () => {
      expect(() => service.calculateBreakdown(0)).toThrow(BadRequestException);
    });

    it('throws BadRequestException for negative price', () => {
      expect(() => service.calculateBreakdown(-50)).toThrow(BadRequestException);
    });

    it('uses default currency when not specified', () => {
      const b = service.calculateBreakdown(100);
      expect(b.currency).toBe('usd');
    });

    it('uses specified currency', () => {
      const b = service.calculateBreakdown(100, 'eur');
      expect(b.currency).toBe('eur');
    });

    it('handles very small amounts correctly', () => {
      const b = service.calculateBreakdown(1);
      expect(b.platformFee).toBe(0.15);
      expect(b.travelerPayout).toBe(0.85);
    });

    it('handles very large amounts correctly', () => {
      const b = service.calculateBreakdown(10000);
      expect(b.platformFee).toBe(1500);
      expect(b.travelerPayout).toBe(8500);
    });

    it('handles decimal amounts with precision', () => {
      const b = service.calculateBreakdown(123.45);
      expect(b.platformFee).toBe(18.52);
      expect(b.travelerPayout).toBe(104.93);
      expect(b.platformFee + b.travelerPayout).toBe(123.45);
    });
  });

  describe('createPaymentIntent()', () => {
    it('calls stripe with correct amount in cents', async () => {
      const breakdown = service.calculateBreakdown(80, 'usd');
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 8000, currency: 'usd' })
      );
    });

    it('uses manual capture method for escrow', async () => {
      const breakdown = service.calculateBreakdown(80);
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ capture_method: 'manual' })
      );
    });

    it('enables automatic payment methods', async () => {
      const breakdown = service.calculateBreakdown(80);
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ automatic_payment_methods: { enabled: true } })
      );
    });

    it('includes platform fee in metadata', async () => {
      const breakdown = service.calculateBreakdown(80);
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { platform_fee: String(breakdown.platformFee) }
        })
      );
    });

    it('handles decimal amounts correctly in cents conversion', async () => {
      const breakdown = service.calculateBreakdown(25.50, 'usd');
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 2550 })
      );
    });

    it('returns payment intent from Stripe', async () => {
      const breakdown = service.calculateBreakdown(80);
      const result = await service.createPaymentIntent(breakdown);
      expect(result.id).toBe('pi_test');
      expect(result.status).toBe('requires_payment_method');
    });
  });

  describe('capturePayment()', () => {
    it('calls stripe capture with payment intent id', async () => {
      await service.capturePayment('pi_test_123');
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.capture).toHaveBeenCalledWith('pi_test_123');
    });

    it('returns captured payment intent', async () => {
      const result = await service.capturePayment('pi_test_123');
      expect(result.id).toBe('pi_test');
      expect(result.status).toBe('succeeded');
    });
  });

  describe('refundPayment()', () => {
    it('calls stripe refund with payment intent id', async () => {
      await service.refundPayment('pi_test_123');
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.refunds.create).toHaveBeenCalledWith({
        payment_intent: 'pi_test_123'
      });
    });

    it('returns refund object', async () => {
      const result = await service.refundPayment('pi_test_123');
      expect(result.id).toBe('ref_test');
    });
  });

  describe('createTransfer()', () => {
    it('calls stripe transfer with correct parameters', async () => {
      await service.createTransfer(85, 'usd', 'acct_test_123');
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.transfers.create).toHaveBeenCalledWith({
        amount: 8500,
        currency: 'usd',
        destination: 'acct_test_123',
      });
    });

    it('converts amount to cents', async () => {
      await service.createTransfer(123.45, 'usd', 'acct_test');
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.transfers.create).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 12345 })
      );
    });

    it('returns transfer object', async () => {
      const result = await service.createTransfer(85, 'usd', 'acct_test');
      expect(result.id).toBe('tr_test');
    });
  });
});
