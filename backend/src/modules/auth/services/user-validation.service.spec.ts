import { Test } from '@nestjs/testing';
import { UserValidationService } from './user-validation.service';
import { UnauthorizedException } from '@nestjs/common';
import { IUserRepository } from '../../users/interfaces/user-repository.interface';

describe('UserValidationService', () => {
  let service: UserValidationService;
  let repository: jest.Mocked<IUserRepository>;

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

    const module = await Test.createTestingModule({
      providers: [
        UserValidationService,
        {
          provide: 'IUserRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get(UserValidationService);
    repository = module.get('IUserRepository');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateUserActive', () => {
    it('returns true when user exists', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED' as const,
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date(),
      };
      repository.findOne.mockResolvedValue(mockUser);

      const result = await service.validateUserActive('u1');

      expect(result).toBe(true);
      expect(repository.findOne).toHaveBeenCalledWith('u1');
    });

    it('throws UnauthorizedException when user does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.validateUserActive('nonexistent')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.validateUserActive('nonexistent')).rejects.toThrow(
        'User is not active',
      );
    });
  });

  describe('getUserForAuth', () => {
    it('returns user when user exists', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED' as const,
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date(),
      };
      repository.findOne.mockResolvedValue(mockUser);

      const result = await service.getUserForAuth('u1');

      expect(result).toEqual(mockUser);
      expect(repository.findOne).toHaveBeenCalledWith('u1');
    });

    it('throws UnauthorizedException when user does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.getUserForAuth('nonexistent')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.getUserForAuth('nonexistent')).rejects.toThrow(
        'Invalid user',
      );
    });
  });
});
