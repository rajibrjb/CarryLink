import { Notification } from '@prisma/client';

/**
 * Repository interface for notification data access
 */
export interface INotificationRepository {
  /**
   * Create a new notification
   */
  create(data: {
    userId: string;
    type: string;
    title: string;
    body?: string;
    data?: any;
  }): Promise<Notification>;

  /**
   * Find notifications for a user
   */
  findByUser(userId: string, unreadOnly?: boolean): Promise<Notification[]>;

  /**
   * Mark a specific notification as read
   */
  markAsRead(notificationId: string, userId: string): Promise<any>;

  /**
   * Mark all unread notifications as read for a user
   */
  markAllAsRead(userId: string): Promise<any>;

  /**
   * Get count of unread notifications for a user
   */
  getUnreadCount(userId: string): Promise<number>;
}
