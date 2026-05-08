import { Test } from '@nestjs/testing';
import { NotificationRepository } from './notification.repository';
import { PrismaService } from '../../../core/database/prisma.service';

describe('NotificationRepository', () => {
  let repository: NotificationRepository;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationRepository,
        {
          provide: PrismaService,
          useValue: {
            notification: {
              create: jest.fn(),
              findMany: jest.fn(),
              updateMany: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    repository = module.get(NotificationRepository);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a notification with all fields', async () => {
      const mockNotification = {
        id: 'n1',
        userId: 'u1',
        type: 'job_created',
        title: 'New Job Offer',
        body: 'John created a job offer',
        data: { jobId: 'j1' },
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(mockNotification);

      const result = await repository.create({
        userId: 'u1',
        type: 'job_created',
        title: 'New Job Offer',
        body: 'John created a job offer',
        data: { jobId: 'j1' },
      });

      expect(result).toEqual(mockNotification);
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'u1',
          type: 'job_created',
          title: 'New Job Offer',
          body: 'John created a job offer',
          data: { jobId: 'j1' },
        },
      });
    });

    it('creates a notification without body and data', async () => {
      const mockNotification = {
        id: 'n2',
        userId: 'u2',
        type: 'system',
        title: 'System Update',
        body: null,
        data: null,
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (prisma.notification.create as jest.Mock).mockResolvedValue(mockNotification);

      const result = await repository.create({
        userId: 'u2',
        type: 'system',
        title: 'System Update',
      });

      expect(result).toEqual(mockNotification);
    });
  });

  describe('findByUser', () => {
    it('returns all notifications for user ordered by date', async () => {
      const mockNotifications = [
        {
          id: 'n2',
          userId: 'u1',
          type: 'job_created',
          title: 'Newer',
          body: null,
          data: null,
          readAt: null,
          createdAt: new Date('2026-01-02'),
          updatedAt: new Date('2026-01-02'),
        },
        {
          id: 'n1',
          userId: 'u1',
          type: 'job_created',
          title: 'Older',
          body: null,
          data: null,
          readAt: new Date('2026-01-01'),
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
        },
      ];
      (prisma.notification.findMany as jest.Mock).mockResolvedValue(mockNotifications);

      const result = await repository.findByUser('u1');

      expect(result).toEqual(mockNotifications);
      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1' },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });

    it('returns only unread notifications when unreadOnly is true', async () => {
      const mockNotifications = [
        {
          id: 'n1',
          userId: 'u1',
          type: 'job_created',
          title: 'Unread',
          body: null,
          data: null,
          readAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      (prisma.notification.findMany as jest.Mock).mockResolvedValue(mockNotifications);

      const result = await repository.findByUser('u1', true);

      expect(result).toEqual(mockNotifications);
      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1', readAt: null },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });

    it('returns empty array when user has no notifications', async () => {
      (prisma.notification.findMany as jest.Mock).mockResolvedValue([]);

      const result = await repository.findByUser('u1');

      expect(result).toEqual([]);
    });
  });

  describe('markAsRead', () => {
    it('marks notification as read for the correct user', async () => {
      const mockResult = { count: 1 };
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await repository.markAsRead('n1', 'u1');

      expect(result).toEqual(mockResult);
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: 'n1', userId: 'u1' },
        data: { readAt: expect.any(Date) },
      });
    });

    it('returns count 0 when notification not found or belongs to different user', async () => {
      const mockResult = { count: 0 };
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await repository.markAsRead('n1', 'wrong-user');

      expect(result.count).toBe(0);
    });
  });

  describe('markAllAsRead', () => {
    it('marks all unread notifications as read for user', async () => {
      const mockResult = { count: 5 };
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await repository.markAllAsRead('u1');

      expect(result).toEqual(mockResult);
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', readAt: null },
        data: { readAt: expect.any(Date) },
      });
    });

    it('returns count 0 when user has no unread notifications', async () => {
      const mockResult = { count: 0 };
      (prisma.notification.updateMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await repository.markAllAsRead('u1');

      expect(result.count).toBe(0);
    });
  });

  describe('getUnreadCount', () => {
    it('returns count of unread notifications', async () => {
      (prisma.notification.count as jest.Mock).mockResolvedValue(7);

      const result = await repository.getUnreadCount('u1');

      expect(result).toBe(7);
      expect(prisma.notification.count).toHaveBeenCalledWith({
        where: { userId: 'u1', readAt: null },
      });
    });

    it('returns 0 when user has no unread notifications', async () => {
      (prisma.notification.count as jest.Mock).mockResolvedValue(0);

      const result = await repository.getUnreadCount('u1');

      expect(result).toBe(0);
    });
  });
});
