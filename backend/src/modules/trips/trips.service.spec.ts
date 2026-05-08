import { Test, TestingModule } from '@nestjs/testing';
import { TripsService } from './trips.service';
import { ITripRepository } from './interfaces/trip-repository.interface';
import { TripSortBy, SortOrder } from '@carryspace/shared';
import { TripStatus } from '@prisma/client';

describe('TripsService', () => {
  let service: TripsService;
  let repository: ITripRepository;

  const mockRepository = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllPaginated: jest.fn(),
    findById: jest.fn(),
    findByUserId: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    exists: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TripsService,
        {
          provide: 'ITripRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<TripsService>(TripsService);
    repository = module.get<ITripRepository>('ITripRepository');

    jest.clearAllMocks();
  });

  describe('findAllPaginated', () => {
    it('should call repository with correct parameters', async () => {
      const mockResult = {
        data: [
          { id: '1', originCity: 'London', traveler: { id: 'u1', fullName: 'John' } },
        ],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      const result = await service.findAllPaginated(1, 10);

      expect(result).toEqual(mockResult);
      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(1, 10, undefined, undefined);
    });

    it('should pass filters to repository', async () => {
      const mockResult = { data: [], total: 0, page: 1, limit: 10 };
      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      const filters = {
        originCity: 'London',
        destCity: 'Paris',
        status: TripStatus.ACTIVE,
      };

      await service.findAllPaginated(1, 10, filters);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(1, 10, filters, undefined);
    });

    it('should pass sort parameters to repository', async () => {
      const mockResult = { data: [], total: 0, page: 1, limit: 10 };
      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      const sort = {
        sortBy: TripSortBy.PRICE_PER_KG,
        sortOrder: SortOrder.DESC,
      };

      await service.findAllPaginated(1, 10, {}, sort);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(1, 10, {}, sort);
    });

    it('should handle different page sizes', async () => {
      const mockResult = { data: [], total: 0, page: 2, limit: 25 };
      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      await service.findAllPaginated(2, 25);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(2, 25, undefined, undefined);
    });
  });
});
