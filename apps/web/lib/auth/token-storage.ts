import { useAuthStore } from '@/store/auth';

export interface ITokenStorage {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  setTokens(accessToken: string, refreshToken: string): void;
  clearTokens(): void;
}

/** Auth tokens live in HTTP-only cookies; client memory holds user profile only. */
class ZustandTokenStorage implements ITokenStorage {
  getAccessToken(): string | null {
    return null;
  }

  getRefreshToken(): string | null {
    return null;
  }

  setTokens(_accessToken: string, _refreshToken: string): void {
    // No-op: backend sets cookies via Set-Cookie
  }

  clearTokens(): void {
    useAuthStore.getState().logout();
  }
}

export const tokenStorage: ITokenStorage = new ZustandTokenStorage();
