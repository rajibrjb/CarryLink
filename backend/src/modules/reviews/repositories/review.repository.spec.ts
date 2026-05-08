import { Test } from '@nestjs/testing';
import { ReviewRepository } from './review.repository';
import { PrismaService } from '../../../core/database/prisma.service';

describe('ReviewRepository', () => {
  let repository: ReviewRepository;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ReviewRepository,
        {
          provide: PrismaService,
          useValue: {
            job: {
              findUnique: jest.fn(),
            },
            review: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    repository = module.get(ReviewRepository);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findJobForReview', () => {
    it('returns job with review relation', async () => {
      const mockJob = {
        id: 'j1',
        travelerId: 't1',
        senderId: 's1',
        status: 'COMPLETED' as const,
        review: {
          id: 'r1',
          jobId: 'j1',
          reviewerId: 's1',
          revieweeId: 't1',
          rating: 5,
          comment: 'Great!',
          role: 'sender',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(mockJob);

      const result = await repository.findJobForReview('j1');

      expect(result).toEqual(mockJob);
      expect(prisma.job.findUnique).toHaveBeenCalledWith({
        where: { id: 'j1' },
        include: {
          review: true,
        },
      });
    });

    it('returns null when job does not exist', async () => {
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findJobForReview('nonexistent');

      expect(result).toBeNull();
    });

    it('returns job with null review when no review exists', async () => {
      const mockJob = {
        id: 'j1',
        travelerId: 't1',
        senderId: 's1',
        status: 'COMPLETED' as const,
        review: null,
      };
      (prisma.job.findUnique as jest.Mock).mockResolvedValue(mockJob);

      const result = await repository.findJobForReview('j1');

      expect(result?.review).toBeNull();
    });
  });

  describe('create', () => {
    it('creates review with user includes', async () => {
      const mockReview = {
        id: 'r1',
        jobId: 'j1',
        reviewerId: 's1',
        revieweeId: 't1',
        rating: 5,
        comment: 'Excellent service!',
        role: 'sender',
        createdAt: new Date(),
        updatedAt: new Date(),
        reviewer: {
          id: 's1',
          fullName: 'Sender User',
          avatarUrl: 'https://example.com/avatar1.jpg',
        },
        reviewee: {
          id: 't1',
          fullName: 'Traveler User',
          avatarUrl: 'https://example.com/avatar2.jpg',
        },
      };
      (prisma.review.create as jest.Mock).mockResolvedValue(mockReview);

      const result = await repository.create({
        jobId: 'j1',
        reviewerId: 's1',
        revieweeId: 't1',
        rating: 5,
        comment: 'Excellent service!',
        role: 'sender',
      });

      expect(result).toEqual(mockReview);
      expect(prisma.review.create).toHaveBeenCalledWith({
        data: {
          jobId: 'j1',
          reviewerId: 's1',
          revieweeId: 't1',
          rating: 5,
          comment: 'Excellent service!',
          role: 'sender',
        },
        include: {
          reviewer: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
          reviewee: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
        },
      });
    });
  });

  describe('findByUser', () => {
    it('returns reviews for user as reviewee with reviewer and job info', async () => {
      const mockReviews = [
        {
          id: 'r1',
          jobId: 'j1',
          reviewerId: 's1',
          revieweeId: 'u1',
          rating: 5,
          comment: 'Great!',
          role: 'sender',
          createdAt: new Date('2026-01-02'),
          updatedAt: new Date('2026-01-02'),
          reviewer: {
            id: 's1',
            fullName: 'Sender User',
            avatarUrl: null,
          },
          job: {
            id: 'j1',
            createdAt: new Date('2026-01-01'),
          },
        },
        {
          id: 'r2',
          jobId: 'j2',
          reviewerId: 's2',
          revieweeId: 'u1',
          rating: 4,
          comment: 'Good',
          role: 'traveler',
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          reviewer: {
            id: 's2',
            fullName: 'Another Sender',
            avatarUrl: null,
          },
          job: {
            id: 'j2',
            createdAt: new Date('2025-12-31'),
          },
        },
      ];
      (prisma.review.findMany as jest.Mock).mockResolvedValue(mockReviews);

      const result = await repository.findByUser('u1');

      expect(result).toEqual(mockReviews);
      expect(prisma.review.findMany).toHaveBeenCalledWith({
        where: { revieweeId: 'u1' },
        include: {
          reviewer: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
          job: {
            select: {
              id: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('returns empty array when user has no reviews', async () => {
      (prisma.review.findMany as jest.Mock).mockResolvedValue([]);

      const result = await repository.findByUser('u1');

      expect(result).toEqual([]);
    });
  });

  describe('findByJob', () => {
    it('returns review for job with user includes', async () => {
      const mockReview = {
        id: 'r1',
        jobId: 'j1',
        reviewerId: 's1',
        revieweeId: 't1',
        rating: 5,
        comment: 'Excellent!',
        role: 'sender',
        createdAt: new Date(),
        updatedAt: new Date(),
        reviewer: {
          id: 's1',
          fullName: 'Sender User',
          avatarUrl: null,
        },
        reviewee: {
          id: 't1',
          fullName: 'Traveler User',
          avatarUrl: null,
        },
      };
      (prisma.review.findUnique as jest.Mock).mockResolvedValue(mockReview);

      const result = await repository.findByJob('j1');

      expect(result).toEqual(mockReview);
      expect(prisma.review.findUnique).toHaveBeenCalledWith({
        where: { jobId: 'j1' },
        include: {
          reviewer: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
          reviewee: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
        },
      });
    });

    it('returns null when job has no review', async () => {
      (prisma.review.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findByJob('j1');

      expect(result).toBeNull();
    });
  });
});
