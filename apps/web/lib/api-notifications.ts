import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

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

export async function getNotifications(token: string): Promise<Notification[]> {
  const response = await axios.get(`${API_URL}/notifications`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
}

export async function getUnreadCount(token: string): Promise<number> {
  const response = await axios.get(`${API_URL}/notifications/unread-count`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.count;
}

export async function markAsRead(notificationId: string, token: string): Promise<void> {
  await axios.patch(
    `${API_URL}/notifications/${notificationId}/read`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
}

export async function markAllAsRead(token: string): Promise<void> {
  await axios.patch(
    `${API_URL}/notifications/read-all`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
}
