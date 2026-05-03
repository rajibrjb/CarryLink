import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule }    from '../../src/app.module';
import { PrismaService } from '../../src/core/database/prisma.service';

describe('Auth API (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();

    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await app.close();
  });

  afterEach(async () => {
    await prisma.user.deleteMany();
  });

  describe('POST /api/auth/register', () => {
    it('successfully registers a new user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'newuser@test.com',
          password: 'SecurePass123!',
          fullName: 'New User',
          phone: '+1234567890',
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(typeof res.body.accessToken).toBe('string');
      expect(typeof res.body.refreshToken).toBe('string');

      // Verify user was created in database
      const user = await prisma.user.findUnique({
        where: { email: 'newuser@test.com' },
      });
      expect(user).toBeTruthy();
      expect(user?.fullName).toBe('New User');
      expect(user?.phone).toBe('+1234567890');
    });

    it('returns 409 when email already exists', async () => {
      // Create first user
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'duplicate@test.com',
          password: 'Pass123!',
          fullName: 'First User',
          phone: null,
        });

      // Try to create second user with same email
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'duplicate@test.com',
          password: 'DifferentPass123!',
          fullName: 'Second User',
          phone: null,
        })
        .expect(409);
    });

    it('returns 400 with missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'incomplete@test.com',
          // missing password and fullName
        })
        .expect(400);
    });

    it('returns 400 with invalid email format', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'not-an-email',
          password: 'Pass123!',
          fullName: 'Test User',
          phone: null,
        })
        .expect(400);
    });

    it('returns 400 with weak password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'user@test.com',
          password: '123',
          fullName: 'Test User',
          phone: null,
        })
        .expect(400);
    });

    it('stores password as hash, not plaintext', async () => {
      const plainPassword = 'SecurePass123!';
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'secure@test.com',
          password: plainPassword,
          fullName: 'Secure User',
          phone: null,
        });

      const user = await prisma.user.findUnique({
        where: { email: 'secure@test.com' },
      });

      expect(user?.passwordHash).toBeDefined();
      expect(user?.passwordHash).not.toBe(plainPassword);
      expect(user?.passwordHash.length).toBeGreaterThan(50); // bcrypt hashes are long
    });

    it('allows registration without phone number', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'nophone@test.com',
          password: 'Pass123!',
          fullName: 'No Phone User',
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');

      const user = await prisma.user.findUnique({
        where: { email: 'nophone@test.com' },
      });
      expect(user?.phone).toBeNull();
    });

    it('sets default kycStatus to PENDING', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'kyc@test.com',
          password: 'Pass123!',
          fullName: 'KYC Test',
          phone: null,
        });

      const user = await prisma.user.findUnique({
        where: { email: 'kyc@test.com' },
      });
      expect(user?.kycStatus).toBe('PENDING');
    });

    it('sets default rating to 0', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'rating@test.com',
          password: 'Pass123!',
          fullName: 'Rating Test',
          phone: null,
        });

      const user = await prisma.user.findUnique({
        where: { email: 'rating@test.com' },
      });
      expect(user?.rating).toBe(0);
      expect(user?.totalReviews).toBe(0);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create test user
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'login@test.com',
          password: 'CorrectPass123!',
          fullName: 'Login Test User',
          phone: null,
        });
    });

    it('successfully logs in with correct credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'CorrectPass123!',
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });

    it('returns 401 with wrong password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'WrongPassword',
        })
        .expect(401);
    });

    it('returns 401 with non-existent email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'AnyPassword123!',
        })
        .expect(401);
    });

    it('returns 400 with missing email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          password: 'Pass123!',
        })
        .expect(400);
    });

    it('returns 400 with missing password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
        })
        .expect(400);
    });

    it('is case-sensitive for email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'LOGIN@test.com', // Different case
          password: 'CorrectPass123!',
        })
        .expect(401);
    });

    it('generates different tokens on each login', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'CorrectPass123!',
        });

      const res2 = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'CorrectPass123!',
        });

      expect(res1.body.accessToken).not.toBe(res2.body.accessToken);
      expect(res1.body.refreshToken).not.toBe(res2.body.refreshToken);
    });
  });

  describe('POST /api/auth/refresh', () => {
    let refreshToken: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'refresh@test.com',
          password: 'Pass123!',
          fullName: 'Refresh Test',
          phone: null,
        });
      refreshToken = res.body.refreshToken;
    });

    it('returns new access token with valid refresh token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(typeof res.body.accessToken).toBe('string');
    });

    it('returns 401 with invalid refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid_token' })
        .expect(401);
    });

    it('returns 400 without refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({})
        .expect(400);
    });
  });

  describe('Protected routes', () => {
    let accessToken: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'protected@test.com',
          password: 'Pass123!',
          fullName: 'Protected Test',
          phone: null,
        });
      accessToken = res.body.accessToken;
    });

    it('allows access to protected route with valid token', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect([200, 404]).toContain(res.status);
    });

    it('returns 401 for protected route without token', async () => {
      await request(app.getHttpServer())
        .get('/api/users/me')
        .expect(401);
    });

    it('returns 401 for protected route with invalid token', async () => {
      await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);
    });

    it('returns 401 for protected route with malformed Authorization header', async () => {
      await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', 'InvalidFormat')
        .expect(401);
    });
  });
});
