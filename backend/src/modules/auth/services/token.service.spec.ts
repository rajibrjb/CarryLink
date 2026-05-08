import { Test } from '@nestjs/testing';
import { TokenService } from './token.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';

describe('TokenService', () => {
  let service: TokenService;
  let jwt: jest.Mocked<JwtService>;
  let config: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockJwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn((key: string, defaultValue?: string) => {
        const values: Record<string, string> = {
          JWT_SECRET: 'test-secret',
          JWT_REFRESH_SECRET: 'test-refresh-secret',
          JWT_EXPIRES_IN: '15m',
          JWT_REFRESH_EXPIRES_IN: '7d',
        };
        return values[key] || defaultValue;
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        TokenService,
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get(TokenService);
    jwt = module.get(JwtService);
    config = module.get(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateTokenPair', () => {
    it('generates both access and refresh tokens', async () => {
      jwt.signAsync
        .mockResolvedValueOnce('access_token')
        .mockResolvedValueOnce('refresh_token');

      const result = await service.generateTokenPair('u1', 'test@example.com');

      expect(result).toEqual({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });
      expect(jwt.signAsync).toHaveBeenCalledTimes(2);
    });

    it('uses correct payload for both tokens', async () => {
      jwt.signAsync
        .mockResolvedValueOnce('access_token')
        .mockResolvedValueOnce('refresh_token');

      await service.generateTokenPair('u1', 'test@example.com');

      const expectedPayload = { sub: 'u1', email: 'test@example.com' };
      expect(jwt.signAsync).toHaveBeenNthCalledWith(1, expectedPayload, {
        secret: 'test-secret',
        expiresIn: '15m',
      });
      expect(jwt.signAsync).toHaveBeenNthCalledWith(2, expectedPayload, {
        secret: 'test-refresh-secret',
        expiresIn: '7d',
      });
    });

    it('uses different secrets for access and refresh tokens', async () => {
      jwt.signAsync
        .mockResolvedValueOnce('access_token')
        .mockResolvedValueOnce('refresh_token');

      await service.generateTokenPair('u1', 'test@example.com');

      const accessCall = (jwt.signAsync as jest.Mock).mock.calls[0];
      const refreshCall = (jwt.signAsync as jest.Mock).mock.calls[1];

      expect(accessCall[1].secret).toBe('test-secret');
      expect(refreshCall[1].secret).toBe('test-refresh-secret');
    });

    it('uses different expiration times for access and refresh tokens', async () => {
      jwt.signAsync
        .mockResolvedValueOnce('access_token')
        .mockResolvedValueOnce('refresh_token');

      await service.generateTokenPair('u1', 'test@example.com');

      const accessCall = (jwt.signAsync as jest.Mock).mock.calls[0];
      const refreshCall = (jwt.signAsync as jest.Mock).mock.calls[1];

      expect(accessCall[1].expiresIn).toBe('15m');
      expect(refreshCall[1].expiresIn).toBe('7d');
    });
  });

  describe('verifyRefreshToken', () => {
    it('returns payload when token is valid', async () => {
      const mockPayload = {
        sub: 'u1',
        email: 'test@example.com',
        iat: 1234567890,
        exp: 1234567890,
      };
      jwt.verifyAsync.mockResolvedValue(mockPayload);

      const result = await service.verifyRefreshToken('valid_token');

      expect(result).toEqual({
        sub: 'u1',
        email: 'test@example.com',
      });
      expect(jwt.verifyAsync).toHaveBeenCalledWith('valid_token', {
        secret: 'test-refresh-secret',
      });
    });

    it('throws UnauthorizedException when token is invalid', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      await expect(service.verifyRefreshToken('invalid_token')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.verifyRefreshToken('invalid_token')).rejects.toThrow(
        'Invalid refresh token',
      );
    });

    it('throws UnauthorizedException when token is expired', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('Token expired'));

      await expect(service.verifyRefreshToken('expired_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
