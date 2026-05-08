import axios from 'axios';
import { unwrapApiData } from '../api-response';
import { tokenStorage } from './token-storage';
import { authEvents, AuthEventType } from './auth-events';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

interface RefreshResponse {
  ok: boolean;
}

class TokenRefreshManager {
  private refreshPromise: Promise<void> | null = null;

  async refresh(): Promise<void> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performRefresh();

    try {
      await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async performRefresh(): Promise<void> {
    try {
      const response = await axios.post(
        `${API_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        }
      );

      unwrapApiData<RefreshResponse>(response.data);

      authEvents.emit({
        type: AuthEventType.TOKEN_REFRESHED,
      });

      return;
    } catch (error) {
      authEvents.emit({ type: AuthEventType.TOKEN_EXPIRED });

      tokenStorage.clearTokens();

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }

      throw error;
    }
  }
}

export const tokenRefreshManager = new TokenRefreshManager();
