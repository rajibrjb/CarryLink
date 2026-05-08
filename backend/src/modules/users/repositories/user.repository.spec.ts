import { Test } from '@nestjs/testing';
import { UserRepository } from './user.repository';
import { PrismaService } from '../../../core/database/prisma.service';

describe('UserRepository', () => {
  let repository: UserRepository;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserRepository,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
              update: jest.fn(),
              create: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    repository = module.get(UserRepository);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findOne', () => {
    it('returns user profile with correct select fields', async () => {
      const mockUser = {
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
      };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.findOne('u1');

      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'u1' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          avatarUrl: true,
          bio: true,
          kycStatus: true,
          rating: true,
          totalReviews: true,
          createdAt: true,
        },
      });
    });

    it('returns null when user does not exist', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findOne('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('updateProfile', () => {
    it('updates user profile with provided fields', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        fullName: 'Updated Name',
        phone: null,
        avatarUrl: 'https://example.com/new-avatar.jpg',
        bio: null,
        kycStatus: 'VERIFIED',
        rating: 4.5,
        totalReviews: 10,
        createdAt: new Date('2026-01-01'),
      };
      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.updateProfile('u1', {
        fullName: 'Updated Name',
        avatarUrl: 'https://example.com/new-avatar.jpg',
      });

      expect(result).toEqual(mockUser);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: {
          fullName: 'Updated Name',
          avatarUrl: 'https://example.com/new-avatar.jpg',
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          avatarUrl: true,
          bio: true,
          kycStatus: true,
          rating: true,
          totalReviews: true,
          createdAt: true,
        },
      });
    });
  });

  describe('findForRatingUpdate', () => {
    it('returns only rating and totalReviews fields', async () => {
      const mockData = { rating: 4.5, totalReviews: 10 };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockData);

      const result = await repository.findForRatingUpdate('u1');

      expect(result).toEqual(mockData);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'u1' },
        select: { rating: true, totalReviews: true },
      });
    });

    it('returns null when user does not exist', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findForRatingUpdate('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('updateRating', () => {
    it('updates rating and totalReviews', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'VERIFIED',
        rating: 4.36,
        totalReviews: 11,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.updateRating('u1', 4.36, 11);

      expect(result.rating).toBe(4.36);
      expect(result.totalReviews).toBe(11);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { rating: 4.36, totalReviews: 11 },
      });
    });
  });

  describe('findByEmail', () => {
    it('returns user when found by email', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hash',
        fullName: 'Test User',
        phone: null,
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        rating: 0,
        totalReviews: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.findByEmail('test@example.com');

      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
    });

    it('returns null when user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findByEmail('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates a new user with provided data', async () => {
      const mockUser = {
        id: 'u1',
        email: 'new@example.com',
        passwordHash: 'hashed_password',
        fullName: 'New User',
        phone: '+1234567890',
        avatarUrl: null,
        bio: null,
        kycStatus: 'PENDING',
        rating: 0,
        totalReviews: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.create({
        email: 'new@example.com',
        passwordHash: 'hashed_password',
        fullName: 'New User',
        phone: '+1234567890',
      });

      expect(result).toEqual(mockUser);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'new@example.com',
          passwordHash: 'hashed_password',
          fullName: 'New User',
          phone: '+1234567890',
        },
      });
    });
  });

  describe('findForValidation', () => {
    it('returns user with passwordHash for validation', async () => {
      const mockUser = {
        id: 'u1',
        email: 'test@example.com',
        passwordHash: 'hashed_password',
        fullName: 'Test User',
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
      };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await repository.findForValidation('test@example.com');

      expect(result).toEqual(mockUser);
      expect(result?.passwordHash).toBe('hashed_password');
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        select: {
          id: true,
          email: true,
          passwordHash: true,
          fullName: true,
          phone: true,
          avatarUrl: true,
          bio: true,
          kycStatus: true,
          kycProviderRef: true,
          rating: true,
          totalReviews: true,
          isActive: true,
          stripeAccountId: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('returns null when user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findForValidation('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });
});
