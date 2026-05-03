import { useEffect, useState, useCallback, useRef } from 'react';
import { useSocket, useSocketEvent } from './useSocket';
import { useAuthStore } from '@/store/auth';

export interface ChatMessage {
  id: string;
  jobId: string;
  senderId: string;
  body: string;
  readAt?: string;
  createdAt: string;
  sender: {
    id: string;
    fullName: string;
    avatarUrl?: string;
  };
}

export interface TypingUser {
  userId: string;
  isTyping: boolean;
}

export function useJobChat(jobId: string) {
  const { socket } = useSocket();
  const user = useAuthStore((state) => state.user);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Join job room on mount
  useEffect(() => {
    if (!socket || !user) return;

    socket.emit('join_job', { jobId, userId: user.id });

    return () => {
      socket.emit('leave_job', { jobId, userId: user.id });
    };
  }, [socket, jobId, user]);

  // Listen for message history
  useSocketEvent<ChatMessage[]>('message_history', (history) => {
    setMessages(history);
  });

  // Listen for new messages
  useSocketEvent<ChatMessage>('message_received', (message) => {
    setMessages((prev) => {
      // Avoid duplicates
      if (prev.some((m) => m.id === message.id)) {
        return prev;
      }
      return [...prev, message];
    });
  });

  // Listen for typing indicators
  useSocketEvent<TypingUser>('user_typing', ({ userId, isTyping }) => {
    if (userId !== user?.id) {
      setOtherUserTyping(isTyping);
    }
  });

  // Send message
  const sendMessage = useCallback(
    (body: string) => {
      if (!socket || !user || !body.trim()) return;

      socket.emit('send_message', {
        jobId,
        senderId: user.id,
        body: body.trim(),
      });

      // Stop typing indicator
      if (isTyping) {
        setIsTyping(false);
        socket.emit('typing', { jobId, userId: user.id, isTyping: false });
      }
    },
    [socket, user, jobId, isTyping]
  );

  // Mark messages as read
  const markAsRead = useCallback(() => {
    if (!socket || !user) return;

    socket.emit('mark_read', { jobId, userId: user.id });
  }, [socket, user, jobId]);

  // Send typing indicator
  const handleTyping = useCallback(
    (typing: boolean) => {
      if (!socket || !user) return;

      setIsTyping(typing);
      socket.emit('typing', { jobId, userId: user.id, isTyping: typing });

      // Auto-stop typing after 3 seconds of inactivity
      if (typing) {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => {
          setIsTyping(false);
          socket.emit('typing', { jobId, userId: user.id, isTyping: false });
        }, 3000);
      }
    },
    [socket, user, jobId]
  );

  return {
    messages,
    sendMessage,
    markAsRead,
    handleTyping,
    isTyping,
    otherUserTyping,
  };
}
