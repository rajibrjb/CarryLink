import { Test, TestingModule } from '@nestjs/testing';
import { JobOffersService } from './job-offers.service';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { JobOfferStatus, JobOfferInitiatorType, TripStatus, RequestStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { JobsService } from '../jobs/jobs.service';

describe('JobOffersService', () => {
  let service: JobOffersService;
  let prisma: PrismaService;
  let notificationsService: NotificationsService;
  let jobsService: JobsService;

  const mockJobOfferRepository = {
    create: jest.fn(),
    findById: jest.fn(),
    findByRequestId: jest.fn(),
    findByTripId: jest.fn(),
    findByUserId: jest.fn(),
    findDuplicate: jest.fn(),
    findExpired: jest.fn(),
    findAllPaginated: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockPrisma = {
    trip: {
      findUnique: jest.fn(),
    },
    request: {
      findUnique: jest.fn(),
    },
    jobOffer: {
      updateMany: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    job: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockNotificationsService = {
    notifyJobOfferCreated: jest.fn(),
    notifyJobOfferAccepted: jest.fn(),
    notifyJobOfferRejected: jest.fn(),
    notifyJobOfferAutoRejected: jest.fn(),
    notifyJobOfferWithdrawn: jest.fn(),
    notifyJobOfferExpired: jest.fn(),
  };

  const mockJobsService = {
    createFromOffer: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobOffersService,
        { provide: 'IJobOfferRepository', useValue: mockJobOfferRepository },
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotificationsService },
        { provide: JobsService, useValue: mockJobsService },
      ],
    }).compile();

    service = module.get<JobOffersService>(JobOffersService);
    prisma = module.get<PrismaService>(PrismaService);
    notificationsService = module.get<NotificationsService>(NotificationsService);
    jobsService = module.get<JobsService>(JobsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create - Traveler initiates', () => {
    it('should create a job offer when traveler offers on a request', async () => {
      const userId = 'traveler-1';
      const trip = {
        id: 'trip-1',
        travelerId: userId,
        originCity: 'New York',
        originCountry: 'USA',
        destCity: 'Los Angeles',
        destCountry: 'USA',
        departureDate: new Date('2026-06-01'),
        status: TripStatus.ACTIVE,
        remainingKg: 50,
        currency: 'USD',
      };

      const request = {
        id: 'request-1',
        senderId: 'sender-1',
        pickupCity: 'New York',
        pickupCountry: 'USA',
        dropoffCity: 'Los Angeles',
        dropoffCountry: 'USA',
        weightKg: 20,
        neededBy: new Date('2026-05-30'),
      };

      const dto = { tripId: 'trip-1', requestId: 'request-1', proposedPrice: 100 };

      mockPrisma.trip.findUnique.mockResolvedValue(trip);
      mockPrisma.request.findUnique.mockResolvedValue(request);
      mockJobOfferRepository.findDuplicate.mockResolvedValue(null);
      mockJobOfferRepository.create.mockResolvedValue({ id: 'offer-1', ...dto });

      const result = await service.create(userId, dto);

      expect(result.id).toBe('offer-1');
      expect(mockJobOfferRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          initiatorType: JobOfferInitiatorType.TRAVELER,
          recipientId: 'sender-1',
        })
      );
      expect(mockNotificationsService.notifyJobOfferCreated).toHaveBeenCalled();
    });

    it('should reject if user is not the trip traveler', async () => {
      const userId = 'other-user';
      const trip = { id: 'trip-1', travelerId: 'traveler-1' };
      const request = { id: 'request-1', senderId: 'sender-1' };

      mockPrisma.trip.findUnique.mockResolvedValue(trip);
      mockPrisma.request.findUnique.mockResolvedValue(request);

      await expect(
        service.create(userId, { tripId: 'trip-1', requestId: 'request-1', proposedPrice: 100 })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject if route does not match', async () => {
      const userId = 'traveler-1';
      const trip = {
        id: 'trip-1',
        travelerId: userId,
        originCity: 'New York',
        originCountry: 'USA',
        destCity: 'Los Angeles',
        destCountry: 'USA',
        status: TripStatus.ACTIVE,
        remainingKg: 50,
      };

      const request = {
        id: 'request-1',
        senderId: 'sender-1',
        pickupCity: 'Boston',
        pickupCountry: 'USA',
        dropoffCity: 'Los Angeles',
        dropoffCountry: 'USA',
        weightKg: 20,
        neededBy: new Date(),
      };

      mockPrisma.trip.findUnique.mockResolvedValue(trip);
      mockPrisma.request.findUnique.mockResolvedValue(request);

      await expect(
        service.create(userId, { tripId: 'trip-1', requestId: 'request-1', proposedPrice: 100 })
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject if trip capacity is insufficient', async () => {
      const userId = 'traveler-1';
      const trip = {
        id: 'trip-1',
        travelerId: userId,
        originCity: 'New York',
        originCountry: 'USA',
        destCity: 'Los Angeles',
        destCountry: 'USA',
        status: TripStatus.ACTIVE,
        remainingKg: 5,
        departureDate: new Date(),
      };

      const request = {
        id: 'request-1',
        senderId: 'sender-1',
        pickupCity: 'New York',
        pickupCountry: 'USA',
        dropoffCity: 'Los Angeles',
        dropoffCountry: 'USA',
        weightKg: 20,
        neededBy: new Date(),
      };

      mockPrisma.trip.findUnique.mockResolvedValue(trip);
      mockPrisma.request.findUnique.mockResolvedValue(request);

      await expect(
        service.create(userId, { tripId: 'trip-1', requestId: 'request-1', proposedPrice: 100 })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('accept', () => {
    it('should accept a job offer and create a job', async () => {
      const userId = 'sender-1';
      const offer = {
        id: 'offer-1',
        recipientId: userId,
        status: JobOfferStatus.PENDING,
        expiresAt: new Date(Date.now() + 86400000),
        tripId: 'trip-1',
        requestId: 'request-1',
        proposedPrice: 100,
        currency: 'USD',
        trip: { id: 'trip-1', travelerId: 'traveler-1' },
        request: { id: 'request-1', senderId: userId },
        initiator: { id: 'traveler-1', fullName: 'Traveler' },
        recipient: { id: userId, fullName: 'Sender' },
      };

      mockJobOfferRepository.findById.mockResolvedValue(offer);

      // Mock transaction
      mockPrisma.$transaction.mockImplementation(async (cb) => {
        return cb({
          jobOffer: {
            update: jest.fn().mockResolvedValue({ ...offer, status: JobOfferStatus.ACCEPTED }),
            findMany: jest.fn().mockResolvedValue([]),
          },
          job: {
            create: jest.fn().mockResolvedValue({ id: 'job-1' }),
          },
        });
      });

      const result = await service.accept('offer-1', userId, {});

      expect(mockNotificationsService.notifyJobOfferAccepted).toHaveBeenCalled();
    });

    it('should reject if user is not the recipient', async () => {
      const offer = {
        id: 'offer-1',
        recipientId: 'other-user',
      };

      mockJobOfferRepository.findById.mockResolvedValue(offer);

      await expect(service.accept('offer-1', 'user-1', {})).rejects.toThrow(ForbiddenException);
    });

    it('should reject if offer is expired', async () => {
      const userId = 'sender-1';
      const offer = {
        id: 'offer-1',
        recipientId: userId,
        status: JobOfferStatus.PENDING,
        expiresAt: new Date(Date.now() - 86400000), // Past date
      };

      mockJobOfferRepository.findById.mockResolvedValue(offer);

      await expect(service.accept('offer-1', userId, {})).rejects.toThrow(BadRequestException);
    });
  });

  describe('reject', () => {
    it('should reject a job offer', async () => {
      const userId = 'sender-1';
      const offer = {
        id: 'offer-1',
        recipientId: userId,
        status: JobOfferStatus.PENDING,
      };

      mockJobOfferRepository.findById.mockResolvedValue(offer);
      mockJobOfferRepository.update.mockResolvedValue({ ...offer, status: JobOfferStatus.REJECTED });

      await service.reject('offer-1', userId, {});

      expect(mockJobOfferRepository.update).toHaveBeenCalledWith('offer-1', expect.any(Object));
      expect(mockNotificationsService.notifyJobOfferRejected).toHaveBeenCalled();
    });
  });

  describe('withdraw', () => {
    it('should withdraw a job offer', async () => {
      const userId = 'traveler-1';
      const offer = {
        id: 'offer-1',
        initiatorId: userId,
        status: JobOfferStatus.PENDING,
      };

      mockJobOfferRepository.findById.mockResolvedValue(offer);
      mockJobOfferRepository.update.mockResolvedValue({ ...offer, status: JobOfferStatus.WITHDRAWN });

      await service.withdraw('offer-1', userId);

      expect(mockJobOfferRepository.update).toHaveBeenCalledWith('offer-1', expect.any(Object));
      expect(mockNotificationsService.notifyJobOfferWithdrawn).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should find a job offer by ID', async () => {
      const offer = { id: 'offer-1' };
      mockJobOfferRepository.findById.mockResolvedValue(offer);

      const result = await service.findOne('offer-1');

      expect(result).toEqual(offer);
    });

    it('should throw NotFoundException if offer not found', async () => {
      mockJobOfferRepository.findById.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });
});
