import { Test, TestingModule } from '@nestjs/testing';
import { JobOfferRepository } from './job-offer.repository';
import { PrismaService } from '../../../core/database/prisma.service';
import { JobOfferStatus, JobOfferInitiatorType } from '@prisma/client';

describe('JobOfferRepository', () => {
  let repository: JobOfferRepository;
  let prisma: PrismaService;

  const mockPrismaJobOffer = {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobOfferRepository,
        {
          provide: PrismaService,
          useValue: {
            jobOffer: mockPrismaJobOffer,
          },
        },
      ],
    }).compile();

    repository = module.get<JobOfferRepository>(JobOfferRepository);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a job offer', async () => {
      const data = {
        tripId: 'trip-1',
        requestId: 'request-1',
        initiatorId: 'user-1',
        recipientId: 'user-2',
        initiatorType: JobOfferInitiatorType.TRAVELER,
        proposedPrice: 100,
        currency: 'USD',
        expiresAt: new Date(),
      };

      const mockOffer = { id: 'offer-1', ...data };
      mockPrismaJobOffer.create.mockResolvedValue(mockOffer);

      const result = await repository.create(data);

      expect(mockPrismaJobOffer.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data,
        })
      );
      expect(result).toEqual(mockOffer);
    });
  });

  describe('findById', () => {
    it('should find a job offer by ID', async () => {
      const mockOffer = { id: 'offer-1', status: JobOfferStatus.PENDING };
      mockPrismaJobOffer.findUnique.mockResolvedValue(mockOffer);

      const result = await repository.findById('offer-1');

      expect(mockPrismaJobOffer.findUnique).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
        include: expect.any(Object),
      });
      expect(result).toEqual(mockOffer);
    });
  });

  describe('findByRequestId', () => {
    it('should find all offers for a request', async () => {
      const mockOffers = [{ id: 'offer-1', requestId: 'request-1' }];
      mockPrismaJobOffer.findMany.mockResolvedValue(mockOffers);

      const result = await repository.findByRequestId('request-1');

      expect(mockPrismaJobOffer.findMany).toHaveBeenCalledWith({
        where: { requestId: 'request-1' },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(mockOffers);
    });
  });

  describe('findDuplicate', () => {
    it('should find duplicate pending offer', async () => {
      const mockOffer = { id: 'offer-1', status: JobOfferStatus.PENDING };
      mockPrismaJobOffer.findFirst.mockResolvedValue(mockOffer);

      const result = await repository.findDuplicate('trip-1', 'request-1');

      expect(mockPrismaJobOffer.findFirst).toHaveBeenCalledWith({
        where: {
          tripId: 'trip-1',
          requestId: 'request-1',
          status: JobOfferStatus.PENDING,
        },
        include: expect.any(Object),
      });
      expect(result).toEqual(mockOffer);
    });
  });

  describe('findExpired', () => {
    it('should find all expired pending offers', async () => {
      const mockOffers = [{ id: 'offer-1', status: JobOfferStatus.PENDING, expiresAt: new Date('2026-01-01') }];
      mockPrismaJobOffer.findMany.mockResolvedValue(mockOffers);

      const result = await repository.findExpired();

      expect(mockPrismaJobOffer.findMany).toHaveBeenCalledWith({
        where: {
          status: JobOfferStatus.PENDING,
          expiresAt: { lt: expect.any(Date) },
        },
        include: expect.any(Object),
      });
      expect(result).toEqual(mockOffers);
    });
  });

  describe('update', () => {
    it('should update a job offer', async () => {
      const updateData = { status: JobOfferStatus.ACCEPTED };
      const mockOffer = { id: 'offer-1', ...updateData };
      mockPrismaJobOffer.update.mockResolvedValue(mockOffer);

      const result = await repository.update('offer-1', updateData);

      expect(mockPrismaJobOffer.update).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
        data: updateData,
        include: expect.any(Object),
      });
      expect(result).toEqual(mockOffer);
    });
  });

  describe('delete', () => {
    it('should delete a job offer', async () => {
      mockPrismaJobOffer.delete.mockResolvedValue({ id: 'offer-1' });

      await repository.delete('offer-1');

      expect(mockPrismaJobOffer.delete).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
      });
    });
  });
});
