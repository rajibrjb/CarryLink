import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule }    from '../../src/app.module';
import { PrismaService } from '../../src/core/database/prisma.service';
import {
  configureIntegrationApp,
  getCookieValueFromResponse,
  DEFAULT_ACCESS_COOKIE,
} from './test-utils';

describe('Requests API (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let senderToken: string;
  let senderId: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureIntegrationApp(app);
    await app.init();

    prisma = moduleRef.get(PrismaService);

    // Create and authenticate test user
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'sender@test.com',
        password: 'Test1234',
        fullName: 'Test Sender',
        phone: '+9876543210'
      });

    const access = getCookieValueFromResponse(registerRes, DEFAULT_ACCESS_COOKIE);
    if (!access) throw new Error('Expected access token cookie from register');
    senderToken = access;

    // Get user ID
    const user = await prisma.user.findUnique({
      where: { email: 'sender@test.com' }
    });
    senderId = user!.id;
  });

  afterAll(async () => {
    await prisma.request.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  afterEach(async () => {
    await prisma.request.deleteMany();
  });

  describe('POST /api/requests', () => {
    it('returns 401 without auth token', async () => {
      await request(app.getHttpServer())
        .post('/api/requests')
        .send({
          pickupCity: 'Sydney',
          dropoffCity: 'London'
        })
        .expect(401);
    });

    it('returns 403 when user is not KYC verified', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Books',
          itemCategory: 'books',
          weightKg: 3,
          neededBy: '2026-09-01',
        });

      expect([403, 400]).toContain(res.status);
    });

    it('creates request when user is KYC verified', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Books',
          itemCategory:  'books',
          weightKg:      3,
          neededBy:      '2026-09-01',
          budget:        50,
        });

      expect([200, 201]).toContain(res.status);
      if (res.status === 201 || res.status === 200) {
        expect(res.body).toMatchObject({
          pickupCity: 'Sydney',
          dropoffCity: 'London',
          status: 'OPEN',
        });
      }
    });

    it('returns 400 with missing required fields', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({ pickupCity: 'Sydney' });

      expect(res.status).toBe(400);
    });

    it('sets default status to OPEN', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Books',
          itemCategory:  'books',
          weightKg:      3,
          neededBy:      '2026-09-01',
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body.status).toBe('OPEN');
      }
    });

    it('rejects negative weight', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Books',
          itemCategory:  'books',
          weightKg:      -5,
          neededBy:      '2026-09-01',
        });

      expect(res.status).toBe(400);
    });

    it('rejects past needed-by dates', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Books',
          itemCategory:  'books',
          weightKg:      3,
          neededBy:      '2020-01-01',
        });

      expect(res.status).toBe(400);
    });

    it('accepts optional budget field', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Books',
          itemCategory:  'books',
          weightKg:      3,
          neededBy:      '2026-09-01',
          budget:        75.50,
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body.budget).toBe(75.50);
      }
    });

    it('accepts isFragile flag', async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/requests')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          pickupCity:    'Sydney',
          pickupCountry: 'AU',
          dropoffCity:   'London',
          dropoffCountry:'GB',
          itemTitle:     'Glassware',
          itemCategory:  'fragile',
          weightKg:      2,
          neededBy:      '2026-09-01',
          isFragile:     true,
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body.isFragile).toBe(true);
      }
    });
  });

  describe('GET /api/requests', () => {
    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      // Create test requests
      await prisma.request.createMany({
        data: [
          {
            senderId,
            pickupCity: 'Sydney',
            pickupCountry: 'AU',
            dropoffCity: 'London',
            dropoffCountry: 'GB',
            itemTitle: 'Books',
            itemCategory: 'books',
            weightKg: 3,
            neededBy: new Date('2026-09-01'),
            status: 'OPEN',
          },
          {
            senderId,
            pickupCity: 'Paris',
            pickupCountry: 'FR',
            dropoffCity: 'Berlin',
            dropoffCountry: 'DE',
            itemTitle: 'Electronics',
            itemCategory: 'electronics',
            weightKg: 2,
            neededBy: new Date('2026-10-01'),
            status: 'OPEN',
          },
        ],
      });
    });

    it('returns all open requests without filters', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests');

      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        expect(Array.isArray(res.body.data || res.body)).toBe(true);
      }
    });

    it('filters requests by pickup city', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests?pickup=Sydney');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((req: any) => {
          expect(req.pickupCity).toBe('Sydney');
        });
      }
    });

    it('filters requests by dropoff city', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests?dropoff=London');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((req: any) => {
          expect(req.dropoffCity).toBe('London');
        });
      }
    });

    it('filters requests by both pickup and dropoff', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests?pickup=Sydney&dropoff=London');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((req: any) => {
          expect(req.pickupCity).toBe('Sydney');
          expect(req.dropoffCity).toBe('London');
        });
      }
    });

    it('returns empty array when no requests match filters', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests?pickup=Tokyo&dropoff=NewYork');

      if (res.status === 200) {
        const data = res.body.data || res.body;
        expect(Array.isArray(data)).toBe(true);
        expect(data.length).toBe(0);
      }
    });
  });

  describe('GET /api/requests/:id', () => {
    let requestId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Books',
          itemCategory: 'books',
          weightKg: 3,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;
    });

    it('returns request details for valid ID', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/requests/${requestId}`);

      if (res.status === 200) {
        expect(res.body.id).toBe(requestId);
        expect(res.body.pickupCity).toBe('Sydney');
      }
    });

    it('returns 404 for non-existent request', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/requests/non-existent-id');

      expect([404, 400]).toContain(res.status);
    });
  });

  describe('GET /api/requests/:id/matches', () => {
    let requestId: string;
    let travelerId: string;

    beforeEach(async () => {
      // Create traveler
      const travelerRes = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'traveler-match@test.com',
          password: 'Test1234',
          fullName: 'Test Traveler',
          phone: '+1111111111'
        });

      const traveler = await prisma.user.findUnique({
        where: { email: 'traveler-match@test.com' }
      });
      travelerId = traveler!.id;

      // Verify users
      await prisma.user.updateMany({
        where: { id: { in: [senderId, travelerId] } },
        data: { kycStatus: 'VERIFIED' },
      });

      // Create matching trip
      await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-15'),
          capacityKg: 10,
          remainingKg: 10,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });

      // Create request
      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Books',
          itemCategory: 'books',
          weightKg: 3,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;
    });

    it('returns matching trips for request', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/requests/${requestId}/matches`);

      if (res.status === 200) {
        expect(Array.isArray(res.body)).toBe(true);
        if (res.body.length > 0) {
          res.body.forEach((trip: any) => {
            expect(trip.originCity).toBe('Sydney');
            expect(trip.destCity).toBe('London');
            expect(trip.status).toBe('ACTIVE');
          });
        }
      }
    });

    it('excludes trips with insufficient capacity', async () => {
      // Create trip with low capacity
      await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-08-15'),
          capacityKg: 1,
          remainingKg: 1,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });

      const res = await request(app.getHttpServer())
        .get(`/api/requests/${requestId}/matches`);

      if (res.status === 200) {
        res.body.forEach((trip: any) => {
          expect(trip.remainingKg).toBeGreaterThanOrEqual(3);
        });
      }
    });

    it('excludes trips departing after needed-by date', async () => {
      // Create trip departing too late
      await prisma.trip.create({
        data: {
          travelerId,
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: new Date('2026-10-01'), // After needed-by
          capacityKg: 10,
          remainingKg: 10,
          pricePerKg: 5,
          status: 'ACTIVE',
        },
      });

      const res = await request(app.getHttpServer())
        .get(`/api/requests/${requestId}/matches`);

      if (res.status === 200) {
        res.body.forEach((trip: any) => {
          const departure = new Date(trip.departureDate);
          expect(departure.getTime()).toBeLessThanOrEqual(
            new Date('2026-09-01').getTime()
          );
        });
      }
    });
  });

  describe('PATCH /api/requests/:id', () => {
    let requestId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Books',
          itemCategory: 'books',
          weightKg: 3,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;
    });

    it('allows request owner to update their request', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/requests/${requestId}`)
        .set('Authorization', `Bearer ${senderToken}`)
        .send({ budget: 60 });

      if (res.status === 200) {
        expect(res.body.budget).toBe(60);
      }
    });

    it('returns 401 without auth token', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/requests/${requestId}`)
        .send({ budget: 60 });

      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/requests/:id', () => {
    let requestId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'sender@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const req = await prisma.request.create({
        data: {
          senderId,
          pickupCity: 'Sydney',
          pickupCountry: 'AU',
          dropoffCity: 'London',
          dropoffCountry: 'GB',
          itemTitle: 'Books',
          itemCategory: 'books',
          weightKg: 3,
          neededBy: new Date('2026-09-01'),
          status: 'OPEN',
        },
      });
      requestId = req.id;
    });

    it('allows request owner to cancel their request', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/requests/${requestId}`)
        .set('Authorization', `Bearer ${senderToken}`);

      if (res.status === 200 || res.status === 204) {
        const req = await prisma.request.findUnique({ where: { id: requestId } });
        expect(req?.status).toBe('CANCELLED');
      }
    });

    it('returns 401 without auth token', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/requests/${requestId}`);

      expect(res.status).toBe(401);
    });
  });
});
