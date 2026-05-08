import { Test, TestingModule } from '@nestjs/testing';
import { TripRepository } from './trip.repository';
import { PrismaService } from '../../../core/database/prisma.service';
import { TripStatus } from '@prisma/client';
import { TripSortBy, SortOrder } from '@carryspace/shared';

describe('TripRepository', () => {
  let repository: TripRepository;
  let prismaService: PrismaService;

  const mockPrismaService = {
    trip: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TripRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    repository = module.get<TripRepository>(TripRepository);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('findAllPaginated', () => {
    it('should return paginated trips with default sorting', async () => {
      const mockTrips = [
        { id: '1', originCity: 'London', status: TripStatus.ACTIVE, traveler: { id: 'u1', fullName: 'John' } },
        { id: '2', originCity: 'Paris', status: TripStatus.ACTIVE, traveler: { id: 'u2', fullName: 'Jane' } },
      ];

      mockPrismaService.trip.findMany.mockResolvedValue(mockTrips);
      mockPrismaService.trip.count.mockResolvedValue(15);

      const result = await repository.findAllPaginated(1, 10);

      expect(result).toEqual({
        data: mockTrips,
        total: 15,
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Object),
        orderBy: { departureDate: 'asc' },
        skip: 0,
        take: 10,
      });

      expect(mockPrismaService.trip.count).toHaveBeenCalledWith({ where: {} });
    });

    it('should handle pagination for page 2', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(15);

      await repository.findAllPaginated(2, 10);

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
        })
      );
    });

    it('should filter by originCity (case-insensitive)', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { originCity: 'london' });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            originCity: { contains: 'london', mode: 'insensitive' },
          },
        })
      );
    });

    it('should filter by destCity (case-insensitive)', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { destCity: 'PARIS' });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            destCity: { contains: 'PARIS', mode: 'insensitive' },
          },
        })
      );
    });

    it('should filter by status', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, { status: TripStatus.ACTIVE });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: TripStatus.ACTIVE },
        })
      );
    });

    it('should apply multiple filters', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {
        originCity: 'London',
        destCity: 'Paris',
        status: TripStatus.ACTIVE,
      });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            originCity: { contains: 'London', mode: 'insensitive' },
            destCity: { contains: 'Paris', mode: 'insensitive' },
            status: TripStatus.ACTIVE,
          },
        })
      );
    });

    it('should sort by pricePerKg ascending', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {}, { sortBy: TripSortBy.PRICE_PER_KG, sortOrder: SortOrder.ASC });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { pricePerKg: 'asc' },
        })
      );
    });

    it('should sort by departureDate descending', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 10, {}, { sortBy: TripSortBy.DEPARTURE_DATE, sortOrder: SortOrder.DESC });

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { departureDate: 'desc' },
        })
      );
    });

    it('should handle empty results', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      const result = await repository.findAllPaginated(99, 10);

      expect(result).toEqual({
        data: [],
        total: 0,
        page: 99,
        limit: 10,
      });
    });

    it('should handle different page sizes', async () => {
      mockPrismaService.trip.findMany.mockResolvedValue([]);
      mockPrismaService.trip.count.mockResolvedValue(0);

      await repository.findAllPaginated(1, 50);

      expect(mockPrismaService.trip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 50,
        })
      );
    });
  });
});
