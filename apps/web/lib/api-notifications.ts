import { api } from './api';
import { unwrapApiData } from './api-response';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body?: string;
  data?: any;
  readAt?: string;
  createdAt: string;
}

export async function getNotifications(): Promise<Notification[]> {
  const response = await api.get('/notifications');
  return unwrapApiData(response.data);
}

export async function getUnreadCount(): Promise<number> {
  const response = await api.get('/notifications/unread-count');
  const data = unwrapApiData<{ count: number }>(response.data);
  return data.count;
}

export async function markAsRead(notificationId: string): Promise<void> {
  await api.patch(`/notifications/${notificationId}/read`);
}

export async function markAllAsRead(): Promise<void> {
  await api.patch('/notifications/read-all');
}
