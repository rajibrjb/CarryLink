import { Test } from '@nestjs/testing';
import { UsersService } from './users.service';
import { NotFoundException } from '@nestjs/common';
import { IUserRepository } from './interfaces/user-repository.interface';

describe('UsersService', () => {
  let service: UsersService;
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
        UsersService,
        {
          provide: 'IUserRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get(UsersService);
    repository = module.get('IUserRepository');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findOne', () => {
    it('returns user profile when user exists', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: '+1234567890',
        avatarUrl: 'https://example.com/avatar.jpg',
        bio: 'Hello world',
        kycStatus: 'VERIFIED' as const,
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date('2026-01-01'),
      };
      repository.findOne.mockResolvedValue(mockUser);

      const result = await service.findOne('u1');

      expect(result).toEqual({
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: '+1234567890',
        avatarUrl: 'https://example.com/avatar.jpg',
        bio: 'Hello world',
        kycStatus: 'VERIFIED',
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date('2026-01-01'),
      });
      expect(repository.findOne).toHaveBeenCalledWith('u1');
    });

    it('throws NotFoundException when user does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        'User not found',
      );
    });
  });

  describe('getProfile', () => {
    it('delegates to findOne', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: '+1234567890',
        avatarUrl: 'https://example.com/avatar.jpg',
        bio: 'Hello world',
        kycStatus: 'VERIFIED' as const,
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date('2026-01-01'),
      };
      repository.findOne.mockResolvedValue(mockUser);

      const result = await service.getProfile('u1');

      expect(result).toEqual(mockUser);
      expect(repository.findOne).toHaveBeenCalled();
    });
  });

  describe('updateProfile', () => {
    it('updates only provided fields', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Updated Name',
        phone: null,
        avatarUrl: 'https://example.com/new-avatar.jpg',
        bio: null,
        kycStatus: 'VERIFIED' as const,
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date('2026-01-01'),
      };
      repository.updateProfile.mockResolvedValue(mockUser);

      const result = await service.updateProfile('u1', {
        fullName: 'Updated Name',
        avatarUrl: 'https://example.com/new-avatar.jpg',
      });

      expect(result.fullName).toBe('Updated Name');
      expect(result.avatarUrl).toBe('https://example.com/new-avatar.jpg');
      expect(result.bio).toBe(null);
      expect(repository.updateProfile).toHaveBeenCalledWith('u1', {
        fullName: 'Updated Name',
        avatarUrl: 'https://example.com/new-avatar.jpg',
      });
    });

    it('updates with all fields', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Full Update',
        phone: '+1234567890',
        avatarUrl: 'https://example.com/full.jpg',
        bio: 'New bio',
        kycStatus: 'PENDING' as const,
        rating: 3.0,
        totalReviews: 5,
        createdAt: new Date('2026-01-01'),
      };
      repository.updateProfile.mockResolvedValue(mockUser);

      const result = await service.updateProfile('u1', {
        fullName: 'Full Update',
        bio: 'New bio',
        avatarUrl: 'https://example.com/full.jpg',
      });

      expect(result.fullName).toBe('Full Update');
      expect(result.bio).toBe('New bio');
    });
  });

  describe('updateRating', () => {
    it('correctly calculates new average rating - adds 5 star to 3 stars average with 1 review', async () => {
      repository.findForRatingUpdate.mockResolvedValue({
        rating: 3,
        totalReviews: 1,
      });
      const mockUpdatedUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED' as const,
        kycProviderRef: null,
        rating: 4,
        totalReviews: 2,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.updateRating.mockResolvedValue(mockUpdatedUser);

      const result = await service.updateRating('u1', 5);

      // (3 * 1 + 5) / (1 + 1) = 8 / 2 = 4.0
      expect(result.rating).toBe(4);
      expect(result.totalReviews).toBe(2);
      expect(repository.updateRating).toHaveBeenCalledWith('u1', 4, 2);
    });

    it('correctly calculates new average rating - adds 3 star to 4.5 average with 10 reviews', async () => {
      repository.findForRatingUpdate.mockResolvedValue({
        rating: 4.5,
        totalReviews: 10,
      });
      const mockUpdatedUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED' as const,
        kycProviderRef: null,
        rating: 4.36,
        totalReviews: 11,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.updateRating.mockResolvedValue(mockUpdatedUser);

      const result = await service.updateRating('u1', 3);

      // (4.5 * 10 + 3) / 11 = 4.363636... → round to 4.36
      expect(result.rating).toBe(4.36);
      expect(result.totalReviews).toBe(11);
      expect(repository.updateRating).toHaveBeenCalledWith('u1', 4.36, 11);
    });

    it('correctly calculates when adding 1 star to a user with 0 reviews', async () => {
      repository.findForRatingUpdate.mockResolvedValue({
        rating: 0,
        totalReviews: 0,
      });
      const mockUpdatedUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING' as const,
        kycProviderRef: null,
        rating: 1,
        totalReviews: 1,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.updateRating.mockResolvedValue(mockUpdatedUser);

      const result = await service.updateRating('u1', 1);

      // first review: rating becomes the new rating value
      expect(result.rating).toBe(1);
      expect(result.totalReviews).toBe(1);
      expect(repository.updateRating).toHaveBeenCalledWith('u1', 1, 1);
    });

    it('correctly rounds to 2 decimal places', async () => {
      repository.findForRatingUpdate.mockResolvedValue({
        rating: 4,
        totalReviews: 3,
      });
      const mockUpdatedUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED' as const,
        kycProviderRef: null,
        rating: 3.75,
        totalReviews: 4,
        isActive: true,
        stripeAccountId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.updateRating.mockResolvedValue(mockUpdatedUser);

      const result = await service.updateRating('u1', 3);

      // (4 * 3 + 3) / 4 = 15 / 4 = 3.75
      expect(result.rating).toBe(3.75);
      expect(repository.updateRating).toHaveBeenCalledWith('u1', 3.75, 4);
    });

    it('throws NotFoundException when user does not exist', async () => {
      repository.findForRatingUpdate.mockResolvedValue(null);

      await expect(service.updateRating('nonexistent', 5)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.updateRating('nonexistent', 5)).rejects.toThrow(
        'User not found',
      );
    });
  });

  describe('submitKYC', () => {
    it('successfully submits KYC data and updates status to PENDING', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: '+1234567890',
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING' as const,
        rating: 0,
        totalReviews: 0,
        createdAt: new Date('2026-01-01'),
      };

      const mockUpdatedUser = {
        ...mockUser,
        kycStatus: 'PENDING' as const,
      };

      const kycData = {
        fullName: 'Test User',
        dateOfBirth: '1990-01-15',
        phoneNumber: '+1234567890',
        address: '123 Main St',
        city: 'New York',
        country: 'United States',
        postalCode: '10001',
        idType: 'passport',
        idDocumentUrl: 'https://storage.example.com/kyc/id.jpg',
        proofOfAddressUrl: 'https://storage.example.com/kyc/address.pdf',
        selfiePhotoUrl: 'https://storage.example.com/kyc/selfie.jpg',
      };

      repository.findOne.mockResolvedValue(mockUser);
      repository.updateKYCStatus.mockResolvedValue(mockUpdatedUser);

      const result = await service.submitKYC('u1', kycData);

      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('kycStatus', 'PENDING');
      expect(result).toHaveProperty('kycProviderRef');
      expect(result.kycProviderRef).toMatch(/^kyc_/);
      expect(repository.findOne).toHaveBeenCalledWith('u1');
      expect(repository.updateKYCStatus).toHaveBeenCalledWith(
        'u1',
        expect.stringMatching(/^kyc_/),
      );
    });

    it('throws NotFoundException when user does not exist', async () => {
      const kycData = {
        fullName: 'Test User',
        dateOfBirth: '1990-01-15',
        phoneNumber: '+1234567890',
        address: '123 Main St',
        city: 'New York',
        country: 'United States',
        postalCode: '10001',
        idType: 'passport',
      };

      repository.findOne.mockResolvedValue(null);

      await expect(service.submitKYC('nonexistent', kycData)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.submitKYC('nonexistent', kycData)).rejects.toThrow(
        'User not found',
      );
    });

    it('generates unique KYC provider references for each submission', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Test User',
        phone: '+1234567890',
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING' as const,
        rating: 0,
        totalReviews: 0,
        createdAt: new Date('2026-01-01'),
      };

      const kycData = {
        fullName: 'Test User',
        dateOfBirth: '1990-01-15',
        phoneNumber: '+1234567890',
        address: '123 Main St',
        city: 'New York',
        country: 'United States',
        postalCode: '10001',
        idType: 'passport',
      };

      repository.findOne.mockResolvedValue(mockUser);
      repository.updateKYCStatus.mockResolvedValue(mockUser);

      const result1 = await service.submitKYC('u1', kycData);
      const result2 = await service.submitKYC('u1', kycData);

      expect(result1.kycProviderRef).not.toBe(result2.kycProviderRef);
      expect(result1.kycProviderRef).toMatch(/^kyc_/);
      expect(result2.kycProviderRef).toMatch(/^kyc_/);
    });
  });
});
