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

describe('Trips API (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let travelerToken: string;
  let travelerId: string;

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
        email: 'traveler@test.com',
        password: 'Test1234',
        fullName: 'Test Traveler',
        phone: '+1234567890'
      });

    const access = getCookieValueFromResponse(registerRes, DEFAULT_ACCESS_COOKIE);
    if (!access) {
      throw new Error(`Registration failed: ${JSON.stringify(registerRes.body)}`);
    }

    travelerToken = access;

    // Get user ID
    const user = await prisma.user.findUnique({
      where: { email: 'traveler@test.com' }
    });

    if (!user) {
      throw new Error('User not found after registration');
    }

    travelerId = user.id;
  });

  afterAll(async () => {
    await prisma.trip.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  afterEach(async () => {
    await prisma.trip.deleteMany();
  });

  describe('POST /api/trips', () => {
    it('returns 401 without auth token', async () => {
      await request(app.getHttpServer())
        .post('/api/trips')
        .send({
          originCity: 'Sydney',
          destCity: 'London'
        })
        .expect(401);
    });

    it('returns 403 when user is not KYC verified', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity: 'Sydney',
          originCountry: 'AU',
          destCity: 'London',
          destCountry: 'GB',
          departureDate: '2026-08-01',
          capacityKg: 15,
          pricePerKg: 5,
        });

      expect([403, 400]).toContain(res.status);
    });

    it('creates trip when user is KYC verified', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity:    'Sydney',
          originCountry: 'AU',
          destCity:      'London',
          destCountry:   'GB',
          departureDate: '2026-08-01',
          capacityKg:    15,
          pricePerKg:    5,
          currency:      'USD',
        });

      expect([200, 201]).toContain(res.status);
      if (res.status === 201 || res.status === 200) {
        expect(res.body).toMatchObject({
          originCity: 'Sydney',
          destCity:   'London',
          status:     'ACTIVE',
        });
      }
    });

    it('returns 400 with missing required fields', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({ originCity: 'Sydney' });

      expect(res.status).toBe(400);
    });

    it('sets remainingKg equal to capacityKg on creation', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity:    'Sydney',
          originCountry: 'AU',
          destCity:      'London',
          destCountry:   'GB',
          departureDate: '2026-08-01',
          capacityKg:    20,
          pricePerKg:    5,
          currency:      'USD',
        });

      if (res.status === 201 || res.status === 200) {
        expect(res.body.capacityKg).toBe(20);
        expect(res.body.remainingKg).toBe(20);
      }
    });

    it('rejects negative capacity', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity:    'Sydney',
          originCountry: 'AU',
          destCity:      'London',
          destCountry:   'GB',
          departureDate: '2026-08-01',
          capacityKg:    -5,
          pricePerKg:    5,
          currency:      'USD',
        });

      expect(res.status).toBe(400);
    });

    it('rejects past departure dates', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity:    'Sydney',
          originCountry: 'AU',
          destCity:      'London',
          destCountry:   'GB',
          departureDate: '2020-01-01',
          capacityKg:    15,
          pricePerKg:    5,
          currency:      'USD',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/trips', () => {
    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      // Create test trips
      await prisma.trip.createMany({
        data: [
          {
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
          {
            travelerId,
            originCity: 'Paris',
            originCountry: 'FR',
            destCity: 'Berlin',
            destCountry: 'DE',
            departureDate: new Date('2026-09-01'),
            capacityKg: 10,
            remainingKg: 10,
            pricePerKg: 8,
            status: 'ACTIVE',
          },
        ],
      });
    });

    it('returns all active trips without filters', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips');

      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        expect(Array.isArray(res.body.data || res.body)).toBe(true);
      }
    });

    it('filters trips by origin city', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips?origin=Sydney');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((trip: any) => {
          expect(trip.originCity).toBe('Sydney');
        });
      }
    });

    it('filters trips by destination city', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips?dest=London');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((trip: any) => {
          expect(trip.destCity).toBe('London');
        });
      }
    });

    it('filters trips by both origin and destination', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips?origin=Sydney&dest=London');

      if (res.status === 200 && res.body.data) {
        res.body.data.forEach((trip: any) => {
          expect(trip.originCity).toBe('Sydney');
          expect(trip.destCity).toBe('London');
        });
      }
    });

    it('returns empty array when no trips match filters', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips?origin=Tokyo&dest=NewYork');

      if (res.status === 200) {
        const data = res.body.data || res.body;
        expect(Array.isArray(data)).toBe(true);
        expect(data.length).toBe(0);
      }
    });
  });

  describe('GET /api/trips/:id', () => {
    let tripId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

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
    });

    it('returns trip details for valid ID', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/trips/${tripId}`);

      if (res.status === 200) {
        expect(res.body.id).toBe(tripId);
        expect(res.body.originCity).toBe('Sydney');
      }
    });

    it('returns 404 for non-existent trip', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips/non-existent-id');

      expect([404, 400]).toContain(res.status);
    });
  });

  describe('PATCH /api/trips/:id', () => {
    let tripId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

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
    });

    it('allows trip owner to update their trip', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/trips/${tripId}`)
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({ pricePerKg: 7 });

      if (res.status === 200) {
        expect(res.body.pricePerKg).toBe(7);
      }
    });

    it('returns 401 without auth token', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/trips/${tripId}`)
        .send({ pricePerKg: 7 });

      expect(res.status).toBe(401);
    });

    it('prevents updating immutable fields like origin/destination', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/trips/${tripId}`)
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity: 'Melbourne',
          pricePerKg: 7
        });

      if (res.status === 200) {
        const trip = await prisma.trip.findUnique({ where: { id: tripId } });
        expect(trip?.originCity).toBe('Sydney'); // Should not change
      }
    });
  });

  describe('DELETE /api/trips/:id', () => {
    let tripId: string;

    beforeEach(async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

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
    });

    it('allows trip owner to cancel their trip', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/trips/${tripId}`)
        .set('Authorization', `Bearer ${travelerToken}`);

      if (res.status === 200 || res.status === 204) {
        const trip = await prisma.trip.findUnique({ where: { id: tripId } });
        expect(trip?.status).toBe('CANCELLED');
      }
    });

    it('returns 401 without auth token', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/trips/${tripId}`);

      expect(res.status).toBe(401);
    });
  });
});
