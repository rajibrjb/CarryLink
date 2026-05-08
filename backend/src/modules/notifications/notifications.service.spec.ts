import { Test } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { INotificationRepository } from './interfaces/notification-repository.interface';
import { EmailQueueService } from './email-queue.service';
import { NotificationsGateway } from './notifications.gateway';
import { ConfigService } from '@nestjs/config';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let repository: jest.Mocked<INotificationRepository>;
  let emailQueue: jest.Mocked<EmailQueueService>;
  let gateway: jest.Mocked<NotificationsGateway>;
  let config: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockRepository: jest.Mocked<INotificationRepository> = {
      create: jest.fn(),
      findByUser: jest.fn(),
      markAsRead: jest.fn(),
      markAllAsRead: jest.fn(),
      getUnreadCount: jest.fn(),
    };

    const mockEmailQueue = {
      queueJobCreatedEmail: jest.fn(),
      queueJobAcceptedEmail: jest.fn(),
      queueJobPaidEmail: jest.fn(),
      queueJobPickedUpEmail: jest.fn(),
      queueJobInTransitEmail: jest.fn(),
      queueJobDeliveredEmail: jest.fn(),
      queueJobCompletedEmail: jest.fn(),
      queueJobDisputedEmail: jest.fn(),
      queueJobRejectedEmail: jest.fn(),
    };

    const mockGateway = {
      emitNotificationToUser: jest.fn(),
    };

    const mockConfig = {
      get: jest.fn((key: string, defaultValue?: string) => {
        if (key === 'FRONTEND_URL') return 'http://localhost:3000';
        return defaultValue;
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: 'INotificationRepository',
          useValue: mockRepository,
        },
        {
          provide: EmailQueueService,
          useValue: mockEmailQueue,
        },
        {
          provide: NotificationsGateway,
          useValue: mockGateway,
        },
        {
          provide: ConfigService,
          useValue: mockConfig,
        },
      ],
    }).compile();

    service = module.get(NotificationsService);
    repository = module.get('INotificationRepository');
    emailQueue = module.get(EmailQueueService);
    gateway = module.get(NotificationsGateway);
    config = module.get(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates notification and emits to WebSocket', async () => {
      const mockNotification = {
        id: 'n1',
        userId: 'u1',
        type: 'job_created',
        title: 'New Job',
        body: 'You have a new job offer',
        data: { jobId: 'j1' },
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.create.mockResolvedValue(mockNotification);

      const result = await service.create(
        'u1',
        'job_created',
        'New Job',
        'You have a new job offer',
        { jobId: 'j1' },
      );

      expect(result).toEqual(mockNotification);
      expect(repository.create).toHaveBeenCalledWith({
        userId: 'u1',
        type: 'job_created',
        title: 'New Job',
        body: 'You have a new job offer',
        data: { jobId: 'j1' },
      });
      expect(gateway.emitNotificationToUser).toHaveBeenCalledWith('u1', mockNotification);
    });

    it('creates notification without body and data', async () => {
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
      repository.create.mockResolvedValue(mockNotification);

      const result = await service.create('u2', 'system', 'System Update');

      expect(result).toEqual(mockNotification);
      expect(repository.create).toHaveBeenCalledWith({
        userId: 'u2',
        type: 'system',
        title: 'System Update',
        body: undefined,
        data: undefined,
      });
    });
  });

  describe('findUserNotifications', () => {
    it('returns all notifications for user', async () => {
      const mockNotifications = [
        {
          id: 'n1',
          userId: 'u1',
          type: 'job_created',
          title: 'Job 1',
          body: null,
          data: null,
          readAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'n2',
          userId: 'u1',
          type: 'job_created',
          title: 'Job 2',
          body: null,
          data: null,
          readAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      repository.findByUser.mockResolvedValue(mockNotifications);

      const result = await service.findUserNotifications('u1');

      expect(result).toEqual(mockNotifications);
      expect(repository.findByUser).toHaveBeenCalledWith('u1', false);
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
      repository.findByUser.mockResolvedValue(mockNotifications);

      const result = await service.findUserNotifications('u1', true);

      expect(result).toEqual(mockNotifications);
      expect(repository.findByUser).toHaveBeenCalledWith('u1', true);
    });
  });

  describe('markAsRead', () => {
    it('marks notification as read', async () => {
      const mockResult = { count: 1 };
      repository.markAsRead.mockResolvedValue(mockResult);

      const result = await service.markAsRead('n1', 'u1');

      expect(result).toEqual(mockResult);
      expect(repository.markAsRead).toHaveBeenCalledWith('n1', 'u1');
    });
  });

  describe('markAllAsRead', () => {
    it('marks all notifications as read', async () => {
      const mockResult = { count: 5 };
      repository.markAllAsRead.mockResolvedValue(mockResult);

      const result = await service.markAllAsRead('u1');

      expect(result).toEqual(mockResult);
      expect(repository.markAllAsRead).toHaveBeenCalledWith('u1');
    });
  });

  describe('getUnreadCount', () => {
    it('returns count of unread notifications', async () => {
      repository.getUnreadCount.mockResolvedValue(7);

      const result = await service.getUnreadCount('u1');

      expect(result).toBe(7);
      expect(repository.getUnreadCount).toHaveBeenCalledWith('u1');
    });
  });

  describe('notifyJobCreated', () => {
    it('creates notification and queues email for job creation', async () => {
      const mockJob = {
        id: 'j1',
        senderId: 's1',
        agreedPrice: 100,
        currency: 'USD',
        request: {
          id: 'r1',
          itemDescription: 'Package',
        },
        trip: {
          fromCity: 'New York',
          toCity: 'Los Angeles',
        },
        sender: {
          fullName: 'Sender Name',
          email: 'sender@example.com',
        },
        traveler: {
          fullName: 'Traveler Name',
        },
      };

      const mockNotification = {
        id: 'n1',
        userId: 's1',
        type: 'job_created',
        title: 'New Job Offer!',
        body: 'Traveler Name created a job offer for your request.',
        data: { jobId: 'j1', requestId: 'r1' },
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.create.mockResolvedValue(mockNotification);

      await service.notifyJobCreated(mockJob);

      expect(repository.create).toHaveBeenCalledWith({
        userId: 's1',
        type: 'job_created',
        title: 'New Job Offer!',
        body: 'Traveler Name created a job offer for your request.',
        data: { jobId: 'j1', requestId: 'r1' },
      });
      expect(gateway.emitNotificationToUser).toHaveBeenCalledWith('s1', mockNotification);
      expect(emailQueue.queueJobCreatedEmail).toHaveBeenCalledWith(
        'sender@example.com',
        expect.any(String),
        expect.any(String),
        expect.any(String),
      );
    });
  });

  describe('notifyJobAccepted', () => {
    it('creates notification and queues email for job acceptance', async () => {
      const mockJob = {
        id: 'j1',
        travelerId: 't1',
        agreedPrice: 100,
        currency: 'USD',
        request: {
          itemDescription: 'Package',
        },
        sender: {
          fullName: 'Sender Name',
        },
        traveler: {
          fullName: 'Traveler Name',
          email: 'traveler@example.com',
        },
      };

      const mockNotification = {
        id: 'n1',
        userId: 't1',
        type: 'job_accepted',
        title: 'Job Accepted!',
        body: 'Sender Name accepted your job offer!',
        data: { jobId: 'j1' },
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.create.mockResolvedValue(mockNotification);

      await service.notifyJobAccepted(mockJob);

      expect(repository.create).toHaveBeenCalledWith({
        userId: 't1',
        type: 'job_accepted',
        title: 'Job Accepted!',
        body: 'Sender Name accepted your job offer!',
        data: { jobId: 'j1' },
      });
      expect(gateway.emitNotificationToUser).toHaveBeenCalledWith('t1', mockNotification);
      expect(emailQueue.queueJobAcceptedEmail).toHaveBeenCalledWith(
        'traveler@example.com',
        expect.any(String),
        expect.any(String),
        expect.any(String),
      );
    });
  });

  describe('notifyJobCompleted', () => {
    it('creates notification and queues email for job completion', async () => {
      const mockJob = {
        id: 'j1',
        travelerId: 't1',
        travelerPayout: 90,
        currency: 'USD',
        request: {
          itemDescription: 'Package',
        },
        sender: {
          fullName: 'Sender Name',
        },
        traveler: {
          fullName: 'Traveler Name',
          email: 'traveler@example.com',
        },
      };

      const mockNotification = {
        id: 'n1',
        userId: 't1',
        type: 'job_completed',
        title: 'Job Completed!',
        body: 'Sender Name confirmed delivery. Funds have been released to you.',
        data: { jobId: 'j1' },
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      repository.create.mockResolvedValue(mockNotification);

      await service.notifyJobCompleted(mockJob);

      expect(repository.create).toHaveBeenCalledWith({
        userId: 't1',
        type: 'job_completed',
        title: 'Job Completed!',
        body: 'Sender Name confirmed delivery. Funds have been released to you.',
        data: { jobId: 'j1' },
      });
      expect(gateway.emitNotificationToUser).toHaveBeenCalledWith('t1', mockNotification);
      expect(emailQueue.queueJobCompletedEmail).toHaveBeenCalledWith(
        'traveler@example.com',
        expect.any(String),
        expect.any(String),
        expect.any(String),
      );
    });
  });
});
