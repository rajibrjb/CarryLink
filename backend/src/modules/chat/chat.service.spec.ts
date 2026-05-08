import { Test } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from '../../core/database/prisma.service';

const makeMessage = (overrides = {}) => ({
  id: 'msg1',
  jobId: 'job1',
  senderId: 'sender1',
  body: 'Hello world',
  readAt: null,
  createdAt: new Date('2026-05-01T10:00:00Z'),
  sender: { id: 'sender1', fullName: 'Sender Name', avatarUrl: 'https://example.com/sender.jpg' },
  ...overrides,
});

describe('ChatService', () => {
  let service: ChatService;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: {
            message: {
              create: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              updateMany: jest.fn(),
              count: jest.fn(),
            },
            job: {
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get(ChatService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createMessage', () => {
    it('creates a message with sender details', async () => {
      (prisma.message.create as jest.Mock).mockResolvedValue(makeMessage());

      const result = await service.createMessage('job1', 'sender1', 'Hello world');

      expect(result.id).toBe('msg1');
      expect(result.body).toBe('Hello world');
      expect(result.sender.fullName).toBe('Sender Name');
      expect(prisma.message.create).toHaveBeenCalledWith({
        data: {
          jobId: 'job1',
          senderId: 'sender1',
          body: 'Hello world',
        },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
        },
      });
    });

    it('returns the full message with sender info on success', async () => {
      const expectedMessage = makeMessage({ id: 'msg2', body: 'Test message' });
      (prisma.message.create as jest.Mock).mockResolvedValue(expectedMessage);

      const result = await service.createMessage('job1', 'sender1', 'Test message');

      expect(result).toEqual(expectedMessage);
      expect(result.id).toBe('msg2');
      expect(result.body).toBe('Test message');
    });
  });

  describe('getJobMessages', () => {
    it('returns messages for a job sorted by createdAt ascending', async () => {
      const messages = [
        makeMessage({ id: 'msg1', body: 'First' }),
        makeMessage({ id: 'msg2', body: 'Second' }),
      ];
      (prisma.message.findMany as jest.Mock).mockResolvedValue(messages);

      const result = await service.getJobMessages('job1');

      expect(result).toHaveLength(2);
      expect(result[0].body).toBe('First');
      expect(result[1].body).toBe('Second');
      expect(prisma.message.findMany).toHaveBeenCalledWith({
        where: { jobId: 'job1' },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('returns empty array when no messages exist', async () => {
      (prisma.message.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getJobMessages('empty-job');

      expect(result).toEqual([]);
    });
  });

  describe('markAsRead', () => {
    it('marks a single message as read', async () => {
      const readMessage = makeMessage({ readAt: new Date('2026-05-01T11:00:00Z') });
      (prisma.message.update as jest.Mock).mockResolvedValue(readMessage);

      const result = await service.markAsRead('msg1');

      expect(result.readAt).not.toBeNull();
      expect(prisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg1' },
        data: { readAt: expect.any(Date) },
      });
    });
  });

  describe('markJobMessagesAsRead', () => {
    it('marks all unread messages from other users in a job as read', async () => {
      const updateManyResult = { count: 3 };
      (prisma.message.updateMany as jest.Mock).mockResolvedValue(updateManyResult);

      const result = await service.markJobMessagesAsRead('job1', 'sender1');

      expect(result.count).toBe(3);
      expect(prisma.message.updateMany).toHaveBeenCalledWith({
        where: {
          jobId: 'job1',
          senderId: { not: 'sender1' },
          readAt: null,
        },
        data: { readAt: expect.any(Date) },
      });
    });

    it('returns 0 when there are no unread messages', async () => {
      (prisma.message.updateMany as jest.Mock).mockResolvedValue({ count: 0 });

      const result = await service.markJobMessagesAsRead('job1', 'sender1');

      expect(result.count).toBe(0);
    });
  });

  describe('getJobUnreadCount', () => {
    it('returns count of unread messages for a job excluding user own messages', async () => {
      (prisma.message.count as jest.Mock).mockResolvedValue(5);

      const result = await service.getJobUnreadCount('job1', 'sender1');

      expect(result).toBe(5);
      expect(prisma.message.count).toHaveBeenCalledWith({
        where: {
          jobId: 'job1',
          senderId: { not: 'sender1' },
          readAt: null,
        },
      });
    });

    it('returns 0 when all messages are read', async () => {
      (prisma.message.count as jest.Mock).mockResolvedValue(0);

      const result = await service.getJobUnreadCount('job1', 'sender1');

      expect(result).toBe(0);
    });
  });

  describe('getUnreadCount', () => {
    it('returns total unread count across all user jobs', async () => {
      (prisma.job.findMany as jest.Mock).mockResolvedValue([{ id: 'job1' }, { id: 'job2' }]);
      (prisma.message.count as jest.Mock).mockResolvedValue(10);

      const result = await service.getUnreadCount('sender1');

      expect(result).toBe(10);
      expect(prisma.job.findMany).toHaveBeenCalledWith({
        where: {
          OR: [{ travelerId: 'sender1' }, { senderId: 'sender1' }],
        },
        select: { id: true },
      });
    });

    it('returns 0 when user has no unread messages', async () => {
      (prisma.job.findMany as jest.Mock).mockResolvedValue([{ id: 'job1' }]);
      (prisma.message.count as jest.Mock).mockResolvedValue(0);

      const result = await service.getUnreadCount('sender1');

      expect(result).toBe(0);
    });
  });
});
