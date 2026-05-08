import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { IUserRepository } from '../users/interfaces/user-repository.interface';
import { TokenService } from './services/token.service';
import { UserValidationService } from './services/user-validation.service';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let repository: jest.Mocked<IUserRepository>;
  let tokenService: jest.Mocked<TokenService>;
  let userValidation: jest.Mocked<UserValidationService>;

  beforeEach(async () => {
    const mockRepository: jest.Mocked<IUserRepository> = {
      findOne: jest.fn(),
      updateProfile: jest.fn(),
      findForRatingUpdate: jest.fn(),
      updateRating: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
      findForValidation: jest.fn(),
      updateKYCStatus: jest.fn(),
    };

    const mockTokenService = {
      generateTokenPair: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };

    const mockUserValidation = {
      validateUserActive: jest.fn(),
      getUserForAuth: jest.fn(),
    };

    const mockJwtService = {
      sign: jest.fn(),
      signAsync: jest.fn(),
      verify: jest.fn(),
      verifyAsync: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: 'IUserRepository',
          useValue: mockRepository,
        },
        {
          provide: TokenService,
          useValue: mockTokenService,
        },
        {
          provide: UserValidationService,
          useValue: mockUserValidation,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get(AuthService);
    repository = module.get('IUserRepository');
    tokenService = module.get(TokenService);
    userValidation = module.get(UserValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('creates user and returns tokens when email is new', async () => {
      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        kycProviderRef: null,
        rating: 0,
        totalReviews: 0,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      const result = await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null,
      });

      expect(result).toEqual({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });
      expect(repository.findByEmail).toHaveBeenCalledWith('a@b.com');
      expect(repository.create).toHaveBeenCalled();
      expect(tokenService.generateTokenPair).toHaveBeenCalledWith('u1', 'a@b.com');
    });

    it('throws ConflictException when email already exists', async () => {
      repository.findByEmail.mockResolvedValue({
        id: 'existing',
        email: 'a@b.com',
        passwordHash: 'hash',
        fullName: 'Existing User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        kycProviderRef: null,
        rating: 0,
        totalReviews: 0,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        service.register({
          email: 'a@b.com',
          password: 'pass',
          fullName: 'Alice',
          phone: null,
        }),
      ).rejects.toThrow(ConflictException);
      await expect(
        service.register({
          email: 'a@b.com',
          password: 'pass',
          fullName: 'Alice',
          phone: null,
        }),
      ).rejects.toThrow('Email already registered');
    });

    it('hashes password before storing', async () => {
      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        kycProviderRef: null,
        rating: 0,
        totalReviews: 0,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      await service.register({
        email: 'a@b.com',
        password: 'plainPassword',
        fullName: 'Alice',
        phone: null,
      });

      const createCall = repository.create.mock.calls[0][0];
      expect(createCall.passwordHash).toBeDefined();
      expect(createCall.passwordHash).not.toBe('plainPassword');
      // Verify it's actually a bcrypt hash
      const isValidHash = await bcrypt.compare('plainPassword', createCall.passwordHash);
      expect(isValidHash).toBe(true);
    });

    it('includes phone number when provided', async () => {
      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
        fullName: 'Alice',
        phone: '+1234567890',
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        kycProviderRef: null,
        rating: 0,
        totalReviews: 0,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: '+1234567890',
      });

      const createCall = repository.create.mock.calls[0][0];
      expect(createCall.phone).toBe('+1234567890');
    });

    it('generates both access and refresh tokens', async () => {
      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        kycProviderRef: null,
        rating: 0,
        totalReviews: 0,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      const result = await service.register({
        email: 'a@b.com',
        password: 'pass123',
        fullName: 'Alice',
        phone: null,
      });

      expect(tokenService.generateTokenPair).toHaveBeenCalledTimes(1);
      expect(result.accessToken).toBe('access_token');
      expect(result.refreshToken).toBe('refresh_token');
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException for unknown email', async () => {
      repository.findForValidation.mockResolvedValue(null);

      await expect(service.login('no@one.com', 'pass')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login('no@one.com', 'pass')).rejects.toThrow(
        'Invalid credentials',
      );
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      repository.findForValidation.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword,
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED',
        kycProviderRef: null,
        rating: 4.5,
        totalReviews: 10,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(service.login('a@b.com', 'wrong')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login('a@b.com', 'wrong')).rejects.toThrow(
        'Invalid credentials',
      );
    });

    it('returns tokens for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      repository.findForValidation.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword,
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED',
        kycProviderRef: null,
        rating: 4.5,
        totalReviews: 10,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      const result = await service.login('a@b.com', 'correct');

      expect(result).toEqual({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });
    });

    it('generates tokens with correct user ID and email', async () => {
      const hashedPassword = await bcrypt.hash('correct', 12);
      repository.findForValidation.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: hashedPassword,
        fullName: 'Alice',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED',
        kycProviderRef: null,
        rating: 4.5,
        totalReviews: 10,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });

      await service.login('a@b.com', 'correct');

      expect(tokenService.generateTokenPair).toHaveBeenCalledWith('u1', 'a@b.com');
    });
  });

  describe('refreshTokens', () => {
    it('returns new tokens when refresh token is valid and user is active', async () => {
      tokenService.verifyRefreshToken.mockResolvedValue({
        sub: 'u1',
        email: 'a@b.com',
      });
      userValidation.validateUserActive.mockResolvedValue(true);
      tokenService.generateTokenPair.mockResolvedValue({
        accessToken: 'new_access_token',
        refreshToken: 'new_refresh_token',
      });

      const result = await service.refreshTokens('valid_refresh_token');

      expect(result).toEqual({
        accessToken: 'new_access_token',
        refreshToken: 'new_refresh_token',
      });
      expect(tokenService.verifyRefreshToken).toHaveBeenCalledWith(
        'valid_refresh_token',
      );
      expect(userValidation.validateUserActive).toHaveBeenCalledWith('u1');
      expect(tokenService.generateTokenPair).toHaveBeenCalledWith('u1', 'a@b.com');
    });

    it('throws when refresh token is invalid', async () => {
      tokenService.verifyRefreshToken.mockRejectedValue(
        new UnauthorizedException('Invalid refresh token'),
      );

      await expect(service.refreshTokens('invalid_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws when user is not active', async () => {
      tokenService.verifyRefreshToken.mockResolvedValue({
        sub: 'u1',
        email: 'a@b.com',
      });
      userValidation.validateUserActive.mockRejectedValue(
        new UnauthorizedException('User is not active'),
      );

      await expect(service.refreshTokens('valid_refresh_token')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.refreshTokens('valid_refresh_token')).rejects.toThrow(
        'User is not active',
      );
    });
  });
});
