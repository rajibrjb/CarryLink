import axios from 'axios';
import { unwrapApiData } from '../api-response';
import { tokenStorage } from './token-storage';
import { authEvents, AuthEventType } from './auth-events';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface TokenRefreshResponse {
  accessToken: string;
  refreshToken: string;
}

class TokenRefreshManager {
  private refreshPromise: Promise<TokenRefreshResponse> | null = null;

  async refresh(): Promise<TokenRefreshResponse> {
    // Prevent concurrent refreshes (Singleton pattern for request)
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performRefresh();

    try {
      const tokens = await this.refreshPromise;
      return tokens;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async performRefresh(): Promise<TokenRefreshResponse> {
    const refreshToken = tokenStorage.getRefreshToken();

    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      // Use direct axios to avoid interceptor loop
      const response = await axios.post(
        `${API_URL}/auth/refresh`,
        { refreshToken }
      );

      const tokens = unwrapApiData<TokenRefreshResponse>(response.data);
      const { accessToken, refreshToken: newRefreshToken } = tokens;

      // Update storage
      tokenStorage.setTokens(accessToken, newRefreshToken);

      // Emit event for observers (socket, etc.)
      authEvents.emit({
        type: AuthEventType.TOKEN_REFRESHED,
        payload: { accessToken, refreshToken: newRefreshToken },
      });

      return tokens;
    } catch (error) {
      // Emit expiry event
      authEvents.emit({ type: AuthEventType.TOKEN_EXPIRED });

      // Clear tokens and redirect
      tokenStorage.clearTokens();

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }

      throw error;
    }
  }
}

// Singleton instance
export const tokenRefreshManager = new TokenRefreshManager();
