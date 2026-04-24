import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService }  from '@nestjs/jwt';
import { PrismaService } from '../../core/database/prisma.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: jest.Mocked<PrismaService>;
  let jwt: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('token')
          }
        },
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
              create: jest.fn(),
            }
          }
        },
      ],
    }).compile();

    service = module.get(AuthService);
    prisma  = module.get(PrismaService);
    jwt = module.get(JwtService);
  });

  describe('register', () => {
    it('creates user and returns tokens when email is new', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      const result = await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(prisma.user.create).toHaveBeenCalled();
    });

    it('throws ConflictException when email already exists', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });

      await expect(service.register({
        email: 'a@b.com',
        password: 'pass',
        fullName: 'Alice',
        phone: null
      })).rejects.toThrow(ConflictException);
    });

    it('hashes password before storing', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      await service.register({
        email: 'a@b.com',
        password: 'plainPassword',
        fullName: 'Alice',
        phone: null
      });

      const createCall = (prisma.user.create as jest.Mock).mock.calls[0][0];
      expect(createCall.data.passwordHash).toBeDefined();
      expect(createCall.data.passwordHash).not.toBe('plainPassword');
    });

    it('includes phone number when provided', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: '+1234567890'
      });

      const createCall = (prisma.user.create as jest.Mock).mock.calls[0][0];
      expect(createCall.data.phone).toBe('+1234567890');
    });

    it('generates both access and refresh tokens', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('access_token')
        .mockReturnValueOnce('refresh_token');

      const result = await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null
      });

      expect(jwt.sign).toHaveBeenCalledTimes(2);
      expect(result.accessToken).toBe('access_token');
      expect(result.refreshToken).toBe('refresh_token');
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException for unknown email', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.login('no@one.com', 'pass'))
        .rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword
      });

      await expect(service.login('a@b.com', 'wrong'))
        .rejects.toThrow(UnauthorizedException);
    });

    it('returns tokens for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword
      });

      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('access_token')
        .mockReturnValueOnce('refresh_token');

      const result = await service.login('a@b.com', 'correct');

      expect(result).toHaveProperty('accessToken', 'access_token');
      expect(result).toHaveProperty('refreshToken', 'refresh_token');
    });

    it('generates tokens with correct payload', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword
      });

      await service.login('a@b.com', 'correct');

      expect(jwt.sign).toHaveBeenCalledWith(
        { sub: 'u1', email: 'a@b.com' },
        expect.any(Object)
      );
    });

    it('uses different secrets for access and refresh tokens', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword
      });

      await service.login('a@b.com', 'correct');

      const calls = (jwt.sign as jest.Mock).mock.calls;
      expect(calls[0][1]).toEqual({ expiresIn: '15m' });
      expect(calls[1][1]).toMatchObject({
        expiresIn: '7d',
        secret: process.env.JWT_REFRESH_SECRET
      });
    });
  });

  describe('signTokens (private method - tested via register/login)', () => {
    it('sets access token expiry to 15 minutes', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null
      });

      const accessTokenCall = (jwt.sign as jest.Mock).mock.calls[0];
      expect(accessTokenCall[1]).toEqual({ expiresIn: '15m' });
    });

    it('sets refresh token expiry to 7 days', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'a@b.com'
      });

      await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null
      });

      const refreshTokenCall = (jwt.sign as jest.Mock).mock.calls[1];
      expect(refreshTokenCall[1]).toMatchObject({ expiresIn: '7d' });
    });
  });
});
