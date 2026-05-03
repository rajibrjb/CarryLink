// backend/src/modules/chat/chat.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async createMessage(jobId: string, senderId: string, body: string) {
    return this.prisma.message.create({
      data: {
        jobId,
        senderId,
        body,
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
  }

  async getJobMessages(jobId: string) {
    return this.prisma.message.findMany({
      where: { jobId },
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
  }

  async markAsRead(messageId: string) {
    return this.prisma.message.update({
      where: { id: messageId },
      data: { readAt: new Date() },
    });
  }

  async markJobMessagesAsRead(jobId: string, userId: string) {
    // Mark all messages in this job as read (except user's own messages)
    return this.prisma.message.updateMany({
      where: {
        jobId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }

  async getJobUnreadCount(jobId: string, userId: string) {
    // Get count of unread messages in a specific job
    return this.prisma.message.count({
      where: {
        jobId,
        senderId: { not: userId },
        readAt: null,
      },
    });
  }

  async getUnreadCount(userId: string) {
    // Get count of unread messages for user's jobs
    const jobs = await this.prisma.job.findMany({
      where: {
        OR: [{ travelerId: userId }, { senderId: userId }],
      },
      select: { id: true },
    });

    const jobIds = jobs.map((j) => j.id);

    return this.prisma.message.count({
      where: {
        jobId: { in: jobIds },
        senderId: { not: userId },
        readAt: null,
      },
    });
  }
}
