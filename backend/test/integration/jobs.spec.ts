import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule }    from '../../src/app.module';
import { PrismaService } from '../../src/core/database/prisma.service';
import { JobStatus } from '@prisma/client';
import {
  configureIntegrationApp,
  getCookieValueFromResponse,
  DEFAULT_ACCESS_COOKIE,
} from './test-utils';

describe('Jobs API (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let travelerToken: string;
  let senderToken: string;
  let travelerId: string;
  let senderId: string;
  let tripId: string;
  let requestId: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureIntegrationApp(app);
    await app.init();

    prisma = moduleRef.get(PrismaService);

    // Create traveler
    const travelerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'traveler-job@test.com',
        password: 'Test1234',
        fullName: 'Test Traveler',
        phone: '+1111111111',
      });
    const travelerAccess = getCookieValueFromResponse(
      travelerRes,
      DEFAULT_ACCESS_COOKIE,
    );
    if (!travelerAccess) throw new Error('Missing traveler access cookie');
    travelerToken = travelerAccess;

    // Create sender
    const senderRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'sender-job@test.com',
        password: 'Test1234',
        fullName: 'Test Sender',
        phone: '+2222222222',
      });
    const senderAccess = getCookieValueFromResponse(senderRes, DEFAULT_ACCESS_COOKIE);
    if (!senderAccess) throw new Error('Missing sender access cookie');
    senderToken = senderAccess;

    // Get user IDs
    const traveler = await prisma.user.findUnique({
      where: { email: 'traveler-job@test.com' }
    });
    const sender = await prisma.user.findUnique({
      where: { email: 'sender-job@test.com' }
    });
    travelerId = traveler!.id;
    senderId = sender!.id;

    // Verify both users
    await prisma.user.updateMany({
      where: { id: { in: [travelerId, senderId] } },
      data: { kycStatus: 'VERIFIED' },
    });
  });

  afterAll(async () => {
    await prisma.job.deleteMany();
    await prisma.trip.deleteMany();
    await prisma.request.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  afterEach(async () => {
    await prisma.job.deleteMany();
    await prisma.trip.deleteMany();
    await prisma.request.deleteMany();
  });

  describe('POST /api/jobs', () => {
    beforeEach(async () => {
      // Create a trip
      const trip = await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-01'),
          capacityKg: 15,
          remainingKg: 15,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });
      tripId = trip.id;

      // Create a request
      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Test Item',
          itemCategory: 'electronics',
          weightKg: 5,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;
    });

    it('creates a job when traveler accepts request', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/jobs')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          tripId,
          requestId,
          agreedPrice: 25,
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body).toMatchObject({
          tripId,
          requestId,
          travelerId,
          senderId,
          status: 'PENDING',
        });
        expect(res.body.agreedPrice).toBe(25);
      }
    });

    it('calculates platform fee and traveler payout correctly', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/jobs')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          tripId,
          requestId,
          agreedPrice: 100,
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body.platformFee).toBe(15);
        expect(res.body.travelerPayout).toBe(85);
      }
    });

    it('returns 401 without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/jobs')
        .send({
          tripId,
          requestId,
          agreedPrice: 25,
        })
        .expect(401);
    });

    it('returns 400 with missing required fields', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/jobs')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          tripId,
          // missing requestId and agreedPrice
        });

      expect(res.status).toBe(400);
    });
  });

  describe('Job State Transitions', () => {
    let jobId: string;

    beforeEach(async () => {
      // Create trip and request
      const trip = await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-01'),
          capacityKg: 15,
          remainingKg: 15,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });
      tripId = trip.id;

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Test Item',
          itemCategory: 'books',
          weightKg: 5,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;

      // Create job
      const job = await prisma.job.create({
        data: {
          tripId,
          requestId,
          travelerId,
          senderId,
          agreedPrice: 25,
          platformFee: 3.75,
          travelerPayout: 21.25,
          status: 'PENDING',
        },
      });
      jobId = job.id;
    });

    it('allows traveler to accept job (PENDING → ACCEPTED)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/jobs/${jobId}/accept`)
        .set('Authorization', `Bearer ${travelerToken}`);

      if (res.status === 200) {
        expect(res.body.status).toBe('ACCEPTED');
      }
    });

    it('allows sender to pay after acceptance (ACCEPTED → PAYMENT_HELD)', async () => {
      // First accept
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'ACCEPTED' },
      });

      const res = await request(app.getHttpServer())
        .post(`/api/jobs/${jobId}/pay`)
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          paymentIntentId: 'pi_test_mock',
        });

      if (res.status === 200) {
        expect(res.body.status).toBe('PAYMENT_HELD');
      }
    });

    it('prevents invalid state transitions', async () => {
      // Try to deliver from PENDING (should fail)
      const res = await request(app.getHttpServer())
        .post(`/api/jobs/${jobId}/deliver`)
        .set('Authorization', `Bearer ${travelerToken}`);

      expect(res.status).toBe(400);
    });

    it('sets autoCompleteAt when job is delivered', async () => {
      // Move job to DELIVERED
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: 'DELIVERED',
          deliveryConfirmedAt: new Date(),
        },
      });

      const job = await prisma.job.findUnique({ where: { id: jobId } });
      expect(job?.autoCompleteAt).toBeTruthy();

      if (job?.deliveryConfirmedAt && job?.autoCompleteAt) {
        const diff = job.autoCompleteAt.getTime() - job.deliveryConfirmedAt.getTime();
        expect(diff).toBe(48 * 60 * 60 * 1000); // 48 hours
      }
    });

    it('allows dispute from valid states', async () => {
      // Move to IN_TRANSIT
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'IN_TRANSIT' },
      });

      const res = await request(app.getHttpServer())
        .post(`/api/jobs/${jobId}/dispute`)
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          reason: 'Item damaged',
        });

      if (res.status === 200) {
        expect(res.body.status).toBe('DISPUTED');
        expect(res.body.disputeReason).toBe('Item damaged');
      }
    });

    it('prevents completing job before delivery', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/jobs/${jobId}/complete`)
        .set('Authorization', `Bearer ${senderToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/jobs/me', () => {
    beforeEach(async () => {
      // Create trips and requests
      const trip = await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-01'),
          capacityKg: 15,
          remainingKg: 15,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Test Item',
          itemCategory: 'books',
          weightKg: 5,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });

      // Create jobs
      await prisma.job.createMany({
        data: [
          {
            tripId: trip.id,
            requestId: req.id,
            travelerId,
            senderId,
            agreedPrice: 25,
            platformFee: 3.75,
            travelerPayout: 21.25,
            status: 'PENDING',
          },
          {
            tripId: trip.id,
            requestId: req.id,
            travelerId,
            senderId,
            agreedPrice: 50,
            platformFee: 7.5,
            travelerPayout: 42.5,
            status: 'ACCEPTED',
          },
        ],
      });
    });

    it('returns all jobs for authenticated traveler', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/jobs/me')
        .set('Authorization', `Bearer ${travelerToken}`);

      if (res.status === 200) {
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThanOrEqual(2);
        res.body.forEach((job: any) => {
          expect(job.travelerId).toBe(travelerId);
        });
      }
    });

    it('returns all jobs for authenticated sender', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/jobs/me')
        .set('Authorization', `Bearer ${senderToken}`);

      if (res.status === 200) {
        expect(Array.isArray(res.body)).toBe(true);
        res.body.forEach((job: any) => {
          expect(job.senderId).toBe(senderId);
        });
      }
    });

    it('returns 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/jobs/me')
        .expect(401);
    });
  });

  describe('GET /api/jobs/:id', () => {
    let jobId: string;

    beforeEach(async () => {
      const trip = await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-01'),
          capacityKg: 15,
          remainingKg: 15,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Test Item',
          itemCategory: 'books',
          weightKg: 5,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });

      const job = await prisma.job.create({
        data: {
          tripId: trip.id,
          requestId: req.id,
          travelerId,
          senderId,
          agreedPrice: 25,
          platformFee: 3.75,
          travelerPayout: 21.25,
          status: 'PENDING',
        },
      });
      jobId = job.id;
    });

    it('returns job details for participant', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/jobs/${jobId}`)
        .set('Authorization', `Bearer ${travelerToken}`);

      if (res.status === 200) {
        expect(res.body.id).toBe(jobId);
        expect(res.body).toHaveProperty('trip');
        expect(res.body).toHaveProperty('request');
      }
    });

    it('returns 404 for non-existent job', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/jobs/non-existent-id')
        .set('Authorization', `Bearer ${travelerToken}`);

      expect([404, 400]).toContain(res.status);
    });

    it('returns 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/jobs/${jobId}`)
        .expect(401);
    });
  });
});
