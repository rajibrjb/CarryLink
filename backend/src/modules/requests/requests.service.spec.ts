import { Test, TestingModule } from '@nestjs/testing';
import { RequestsService } from './requests.service';
import { IRequestRepository } from './interfaces/request-repository.interface';
import { MatchingService } from '../matching/matching.service';
import { PrismaService } from '../../core/database/prisma.service';
import { RequestSortBy, SortOrder } from '@carryspace/shared';
import { RequestStatus } from '@prisma/client';

describe('RequestsService', () => {
  let service: RequestsService;
  let repository: IRequestRepository;

  const mockRepository = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllPaginated: jest.fn(),
    findById: jest.fn(),
    findByUserId: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    getJobOffers: jest.fn(),
    exists: jest.fn(),
  };

  const mockMatchingService = {
    findMatchingTrips: jest.fn(),
  };

  const mockPrismaService = {
    trip: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestsService,
        {
          provide: 'IRequestRepository',
          useValue: mockRepository,
        },
        {
          provide: MatchingService,
          useValue: mockMatchingService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<RequestsService>(RequestsService);
    repository = module.get<IRequestRepository>('IRequestRepository');

    jest.clearAllMocks();
  });

  describe('findAllPaginated', () => {
    it('should call repository with correct parameters', async () => {
      const mockResult = {
        data: [
          { id: '1', pickupCity: 'London', sender: { id: 'u1', fullName: 'John' } },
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
        pickupCity: 'Tokyo',
        dropoffCity: 'Seoul',
        status: RequestStatus.OPEN,
      };

      await service.findAllPaginated(1, 10, filters);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(1, 10, filters, undefined);
    });

    it('should pass sort parameters to repository', async () => {
      const mockResult = { data: [], total: 0, page: 1, limit: 10 };
      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      const sort = {
        sortBy: RequestSortBy.BUDGET,
        sortOrder: SortOrder.ASC,
      };

      await service.findAllPaginated(1, 10, {}, sort);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(1, 10, {}, sort);
    });

    it('should handle different page and limit values', async () => {
      const mockResult = { data: [], total: 100, page: 5, limit: 20 };
      mockRepository.findAllPaginated.mockResolvedValue(mockResult);

      await service.findAllPaginated(5, 20);

      expect(mockRepository.findAllPaginated).toHaveBeenCalledWith(5, 20, undefined, undefined);
    });
  });
});
