'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Check, CheckCheck } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuthStore } from '@/store/auth';
import { useNotificationsStore } from '@/store/notifications';
import { useSocketEvent } from '@/hooks/useSocket';
import type { Notification } from '@/lib/api-notifications';
import { formatDistanceToNow } from 'date-fns';

export function NotificationsDropdown() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const token = useAuthStore((state) => state.accessToken);
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    addNotification,
  } = useNotificationsStore();

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (open && token) {
      fetchNotifications(token);
    }
  }, [open, token, fetchNotifications]);

  // Fetch unread count on mount
  useEffect(() => {
    if (token) {
      fetchUnreadCount(token);
    }
  }, [token, fetchUnreadCount]);

  // Listen for real-time notifications
  useSocketEvent<Notification>('notification_received', (notification) => {
    addNotification(notification);
  });

  const handleNotificationClick = async (notification: Notification) => {
    if (!token) return;

    // Mark as read
    if (!notification.readAt) {
      await markAsRead(notification.id, token);
    }

    // Navigate based on notification type
    const jobId = notification.data?.jobId;
    const requestId = notification.data?.requestId;

    if (jobId) {
      router.push(`/jobs/${jobId}`);
    } else if (requestId) {
      router.push(`/requests/${requestId}`);
    }

    setOpen(false);
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    await markAllAsRead(token);
  };

  const displayNotifications = notifications.slice(0, 10);

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button className="relative p-2 text-gray-700 hover:text-primary-600 rounded-full hover:bg-gray-100 transition">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="w-96 bg-white rounded-lg shadow-lg border border-gray-200 p-2 z-50"
          align="end"
          sideOffset={8}
        >
          <div className="flex items-center justify-between p-3 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                <CheckCheck className="w-3 h-3" />
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {displayNotifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                No notifications yet
              </div>
            ) : (
              displayNotifications.map((notification) => (
                <DropdownMenu.Item
                  key={notification.id}
                  className="p-3 hover:bg-gray-50 cursor-pointer rounded-md border-b border-gray-100 last:border-b-0 focus:outline-none focus:bg-gray-50"
                  onSelect={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-2 h-2 mt-2 rounded-full flex-shrink-0 ${
                        notification.readAt ? 'bg-gray-300' : 'bg-primary-500'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm ${
                          notification.readAt
                            ? 'text-gray-700'
                            : 'text-gray-900 font-semibold'
                        }`}
                      >
                        {notification.title}
                      </p>
                      {notification.body && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {notification.body}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDistanceToNow(new Date(notification.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>
                </DropdownMenu.Item>
              ))
            )}
          </div>

          {displayNotifications.length > 0 && (
            <div className="p-2 border-t border-gray-200">
              <button
                onClick={() => {
                  router.push('/notifications');
                  setOpen(false);
                }}
                className="w-full text-center text-sm text-primary-600 hover:text-primary-700 font-medium py-2"
              >
                View all notifications
              </button>
            </div>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
