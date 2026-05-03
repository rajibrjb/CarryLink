import { useAuthStore } from '@/store/auth';

// Strategy interface
export interface ITokenStorage {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  setTokens(accessToken: string, refreshToken: string): void;
  clearTokens(): void;
}

// Zustand implementation (current strategy)
class ZustandTokenStorage implements ITokenStorage {
  getAccessToken(): string | null {
    return useAuthStore.getState().accessToken;
  }

  getRefreshToken(): string | null {
    return useAuthStore.getState().refreshToken;
  }

  setTokens(accessToken: string, refreshToken: string): void {
    useAuthStore.getState().setTokens(accessToken, refreshToken);
  }

  clearTokens(): void {
    useAuthStore.getState().logout();
  }
}

// Future: Cookie-based storage (for httpOnly cookies)
// class CookieTokenStorage implements ITokenStorage {
//   getAccessToken(): string | null {
//     // Cookies sent automatically, no client-side access needed
//     return null;
//   }
//
//   getRefreshToken(): string | null {
//     return null;
//   }
//
//   setTokens(accessToken: string, refreshToken: string): void {
//     // No-op: Backend sets cookies via Set-Cookie header
//   }
//
//   clearTokens(): void {
//     // Call logout endpoint to clear cookies
//   }
// }

// Singleton instance
export const tokenStorage: ITokenStorage = new ZustandTokenStorage();
