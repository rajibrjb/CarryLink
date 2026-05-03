import { Socket } from 'socket.io-client';
import { authEvents, AuthEventType } from '../auth/auth-events';
import { tokenStorage } from '../auth/token-storage';

export class SocketManager {
  private socket: Socket | null = null;
  private unsubscribe: (() => void) | null = null;

  setSocket(socket: Socket): void {
    this.socket = socket;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Subscribe to token refresh events
    this.unsubscribe = authEvents.subscribe(
      AuthEventType.TOKEN_REFRESHED,
      this.handleTokenRefresh.bind(this)
    );

    // Subscribe to logout events
    const logoutUnsub = authEvents.subscribe(
      AuthEventType.LOGOUT,
      this.handleLogout.bind(this)
    );

    // Store both unsubscribe functions
    const originalUnsub = this.unsubscribe;
    this.unsubscribe = () => {
      originalUnsub?.();
      logoutUnsub();
    };
  }

  private handleTokenRefresh(): void {
    if (!this.socket) return;

    const newToken = tokenStorage.getAccessToken();
    if (newToken) {
      // Update socket auth and reconnect
      this.socket.io.opts.auth = { token: newToken };
      this.socket.disconnect().connect();
    }
  }

  private handleLogout(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  cleanup(): void {
    this.unsubscribe?.();
    this.socket?.disconnect();
    this.socket = null;
  }
}
