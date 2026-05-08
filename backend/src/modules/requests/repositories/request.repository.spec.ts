import { Test, TestingModule } from '@nestjs/testing';
import { RequestRepository } from './request.repository';
import { PrismaService } from '../../../core/database/prisma.service';
import { RequestStatus } from '@prisma/client';
import { RequestSortBy, SortOrder } from '@carryspace/shared';

describe('RequestRepository', () => {
  let repository: RequestRepository;
  let prismaService: PrismaService;

  const mockPrismaService = {
    request: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    job: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    repository = module.get<RequestRepository>(RequestRepository);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('findAllPaginated', () => {
    it('should return paginated requests with default sorting', async () => {
      const mockRequests = [
        { id: '1', pickupCity: 'London', status: RequestStatus.OPEN, sender: { id: 'u1', fullName: 'John' } },
        { id: '2', pickupCity: 'Paris', status: RequestStatus.OPEN, sender: { id: 'u2', fullName: 'Jane' } },
      ];

      mockPrismaService.request.findMany.mockResolvedValue(mockRequests);
      mockPrismaService.request.count.mockResolvedValue(20);

      const result = await repository.findAllPaginated(1, 10);

      expect(result).toEqual({
        data: mockRequests,
        total: 20,
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Object),
        orderBy: { neededBy: 'asc' },
        skip: 0,
        take: 10,
      });

      expect(mockPrismaService.request.count).toHaveBeenCalledWith({ where: {} });
    });

    it('should handle pagination for page 3', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(50);

      await repository.findAllPaginated(3, 10);

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20,
          take: 10,
        })
      );
    });

    it('should filter by pickupCity (case-insensitive)', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { pickupCity: 'tokyo' });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            pickupCity: { contains: 'tokyo', mode: 'insensitive' },
          },
        })
      );
    });

    it('should filter by dropoffCity (case-insensitive)', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { dropoffCity: 'NEW YORK' });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            dropoffCity: { contains: 'NEW YORK', mode: 'insensitive' },
          },
        })
      );
    });

    it('should filter by status', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { status: RequestStatus.MATCHED });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: RequestStatus.MATCHED },
        })
      );
    });

    it('should apply multiple filters', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {
        pickupCity: 'London',
        dropoffCity: 'Paris',
        status: RequestStatus.OPEN,
      });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            pickupCity: { contains: 'London', mode: 'insensitive' },
            dropoffCity: { contains: 'Paris', mode: 'insensitive' },
            status: RequestStatus.OPEN,
          },
        })
      );
    });

    it('should sort by budget ascending', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {}, { sortBy: RequestSortBy.BUDGET, sortOrder: SortOrder.ASC });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { budget: 'asc' },
        })
      );
    });

    it('should sort by weightKg descending', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {}, { sortBy: RequestSortBy.WEIGHT_KG, sortOrder: SortOrder.DESC });

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { weightKg: 'desc' },
        })
      );
    });

    it('should handle empty results', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      const result = await repository.findAllPaginated(1, 10);

      expect(result).toEqual({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
      });
    });

    it('should handle custom limit', async () => {
      mockPrismaService.request.findMany.mockResolvedValue([]);
      mockPrismaService.request.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 25);

      expect(mockPrismaService.request.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 25,
        })
      );
    });
  });
});
