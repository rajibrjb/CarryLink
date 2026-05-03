import { create } from 'zustand';
import type { Notification } from '@/lib/api-notifications';
import * as api from '@/lib/api-notifications';

interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchNotifications: (token: string) => Promise<void>;
  fetchUnreadCount: (token: string) => Promise<void>;
  markAsRead: (notificationId: string, token: string) => Promise<void>;
  markAllAsRead: (token: string) => Promise<void>;
  addNotification: (notification: Notification) => void;
  clearNotifications: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  fetchNotifications: async (token: string) => {
    set({ isLoading: true, error: null });
    try {
      const notifications = await api.getNotifications(token);
      const unreadCount = notifications.filter(n => !n.readAt).length;
      set({ notifications, unreadCount, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchUnreadCount: async (token: string) => {
    try {
      const unreadCount = await api.getUnreadCount(token);
      set({ unreadCount });
    } catch (error: any) {
      console.error('Failed to fetch unread count:', error);
    }
  },

  markAsRead: async (notificationId: string, token: string) => {
    try {
      await api.markAsRead(notificationId, token);

      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error: any) {
      console.error('Failed to mark notification as read:', error);
    }
  },

  markAllAsRead: async (token: string) => {
    try {
      await api.markAllAsRead(token);

      set((state) => ({
        notifications: state.notifications.map((n) => ({
          ...n,
          readAt: n.readAt || new Date().toISOString(),
        })),
        unreadCount: 0,
      }));
    } catch (error: any) {
      console.error('Failed to mark all notifications as read:', error);
    }
  },

  addNotification: (notification: Notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },

  clearNotifications: () => {
    set({ notifications: [], unreadCount: 0 });
  },
}));
