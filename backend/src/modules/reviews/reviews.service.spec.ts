import { Test } from '@nestjs/testing';
import { ReviewsService } from './reviews.service';
import { IReviewRepository } from './interfaces/review-repository.interface';
import { UsersService } from '../users/users.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

const makeJob = (overrides = {}) => ({
  id: 'job1',
  tripId: 'trip1',
  requestId: 'req1',
  travelerId: 'traveler1',
  senderId: 'sender1',
  agreedPrice: 100,
  platformFee: 10,
  travelerPayout: 90,
  currency: 'USD',
  stripePaymentIntentId: null,
  stripeTransferId: null,
  pickupConfirmedAt: null,
  pickupPhoto: null,
  deliveryConfirmedAt: new Date(),
  deliveryPhoto: null,
  autoCompleteAt: null,
  status: 'COMPLETED' as const,
  disputeReason: null,
  review: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const makeReview = (overrides = {}) => ({
  id: 'rev1',
  jobId: 'job1',
  reviewerId: 'sender1',
  revieweeId: 'traveler1',
  rating: 5,
  comment: 'Great service!',
  role: 'traveler' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  reviewer: { id: 'sender1', fullName: 'Sender Name', avatarUrl: null },
  reviewee: { id: 'traveler1', fullName: 'Traveler Name', avatarUrl: null },
  ...overrides,
});

describe('ReviewsService', () => {
  let service: ReviewsService;
  let repository: jest.Mocked<IReviewRepository>;
  let usersService: jest.Mocked<UsersService>;

  beforeEach(async () => {
    const mockRepository: jest.Mocked<IReviewRepository> = {
      findJobForReview: jest.fn(),
      create: jest.fn(),
      findByUser: jest.fn(),
      findByJob: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ReviewsService,
        {
          provide: 'IReviewRepository',
          useValue: mockRepository,
        },
        {
          provide: UsersService,
          useValue: {
            updateRating: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(ReviewsService);
    repository = module.get('IReviewRepository');
    usersService = module.get(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a review when job is completed and user is a participant', async () => {
      const mockJob = makeJob();
      repository.findJobForReview.mockResolvedValue(mockJob);
      repository.create.mockResolvedValue(makeReview());

      const result = await service.create('sender1', {
        jobId: 'job1',
        rating: 5,
        comment: 'Great',
      });

      expect(result).toBeDefined();
      expect(repository.create).toHaveBeenCalledWith({
        jobId: 'job1',
        reviewerId: 'sender1',
        revieweeId: 'traveler1',
        rating: 5,
        comment: 'Great',
        role: 'sender',
      });
      expect(usersService.updateRating).toHaveBeenCalledWith('traveler1', 5);
    });

    it('throws NotFoundException when job does not exist', async () => {
      repository.findJobForReview.mockResolvedValue(null);

      await expect(
        service.create('sender1', { jobId: 'nonexistent', rating: 5, comment: null }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when job is not completed', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob({ status: 'IN_TRANSIT' }));

      await expect(
        service.create('sender1', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create('sender1', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow('Can only review completed jobs');
    });

    it('throws ForbiddenException when user is not a participant', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob());

      await expect(
        service.create('stranger', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.create('stranger', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow('Only job participants can leave reviews');
    });

    it('throws ConflictException when review already exists', async () => {
      repository.findJobForReview.mockResolvedValue(
        makeJob({
          review: {
            id: 'existing',
            jobId: 'job1',
            reviewerId: 'sender1',
            revieweeId: 'traveler1',
            rating: 4,
            comment: 'Old',
            role: 'sender',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        }),
      );

      await expect(
        service.create('sender1', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow(ConflictException);
      await expect(
        service.create('sender1', { jobId: 'job1', rating: 5, comment: null }),
      ).rejects.toThrow('Review already exists for this job');
    });

    it('correctly determines reviewee when reviewer is traveler', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob());
      repository.create.mockResolvedValue(makeReview());

      await service.create('traveler1', { jobId: 'job1', rating: 5, comment: null });

      expect(repository.create).toHaveBeenCalledWith({
        jobId: 'job1',
        reviewerId: 'traveler1',
        revieweeId: 'sender1',
        rating: 5,
        comment: null,
        role: 'traveler',
      });
    });

    it('correctly determines reviewee when reviewer is sender', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob());
      repository.create.mockResolvedValue(makeReview());

      await service.create('sender1', { jobId: 'job1', rating: 4, comment: null });

      expect(repository.create).toHaveBeenCalledWith({
        jobId: 'job1',
        reviewerId: 'sender1',
        revieweeId: 'traveler1',
        rating: 4,
        comment: null,
        role: 'sender',
      });
    });

    it('passes comment to repository when provided', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob());
      repository.create.mockResolvedValue(makeReview());

      await service.create('sender1', {
        jobId: 'job1',
        rating: 5,
        comment: 'Excellent service',
      });

      expect(repository.create).toHaveBeenCalledWith({
        jobId: 'job1',
        reviewerId: 'sender1',
        revieweeId: 'traveler1',
        rating: 5,
        comment: 'Excellent service',
        role: 'sender',
      });
    });

    it('updates reviewee rating after creating review', async () => {
      repository.findJobForReview.mockResolvedValue(makeJob());
      repository.create.mockResolvedValue(makeReview());

      await service.create('sender1', { jobId: 'job1', rating: 4, comment: null });

      expect(usersService.updateRating).toHaveBeenCalledWith('traveler1', 4);
    });
  });

  describe('findByUser', () => {
    it('returns reviews for user from repository', async () => {
      const mockReviews = [
        makeReview({ id: 'rev1', rating: 5 }),
        makeReview({ id: 'rev2', rating: 4 }),
      ];
      repository.findByUser.mockResolvedValue(mockReviews as any);

      const result = await service.findByUser('traveler1');

      expect(result).toEqual(mockReviews);
      expect(repository.findByUser).toHaveBeenCalledWith('traveler1');
    });

    it('returns empty array when user has no reviews', async () => {
      repository.findByUser.mockResolvedValue([]);

      const result = await service.findByUser('newuser');

      expect(result).toEqual([]);
    });
  });

  describe('findByJob', () => {
    it('returns review for job from repository', async () => {
      const mockReview = makeReview();
      repository.findByJob.mockResolvedValue(mockReview);

      const result = await service.findByJob('job1');

      expect(result).toEqual(mockReview);
      expect(repository.findByJob).toHaveBeenCalledWith('job1');
    });

    it('returns null when job has no review', async () => {
      repository.findByJob.mockResolvedValue(null);

      const result = await service.findByJob('noreview');

      expect(result).toBeNull();
    });
  });
});
