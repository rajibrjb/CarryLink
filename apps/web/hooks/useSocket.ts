import { useEffect } from 'react';
import { useSocketContext } from '@/lib/socket-provider';

export function useSocket() {
  const { socket, isConnected } = useSocketContext();

  return { socket, isConnected };
}

export function useSocketEvent<T = any>(
  event: string,
  callback: (data: T) => void,
) {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket) return;

    socket.on(event, callback);

    return () => {
      socket.off(event, callback);
    };
  }, [socket, event, callback]);
}
