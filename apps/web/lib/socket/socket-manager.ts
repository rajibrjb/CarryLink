import { Socket } from 'socket.io-client';
import { authEvents, AuthEventType } from '../auth/auth-events';

export class SocketManager {
  private socket: Socket | null = null;
  private unsubscribe: (() => void) | null = null;

  setSocket(socket: Socket) {
    this.socket = socket;
    this.setupEventListeners();
  }

  private setupEventListeners() {
    this.unsubscribe = authEvents.subscribe(
      AuthEventType.TOKEN_REFRESHED,
      this.handleTokenRefresh.bind(this)
    );

    const logoutUnsub = authEvents.subscribe(
      AuthEventType.LOGOUT,
      this.handleLogout.bind(this)
    );

    const originalUnsub = this.unsubscribe;
    this.unsubscribe = () => {
      originalUnsub?.();
      logoutUnsub();
    };
  }

  private handleTokenRefresh() {
    if (!this.socket) return;
    // Rotated cookies are sent on reconnect (withCredentials)
    this.socket.disconnect().connect();
  }

  private handleLogout() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  cleanup() {
    this.unsubscribe?.();
    this.socket?.disconnect();
    this.socket = null;
  }
}
