import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { TokenPair } from '../interfaces/token.interface';

function expiresInToMs(expiresIn: string): number {
  const m = /^(\d+)([smhd])$/i.exec(expiresIn.trim());
  if (!m) return 15 * 60 * 1000;
  const n = parseInt(m[1], 10);
  const u = m[2].toLowerCase();
  const table: Record<string, number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return n * (table[u] ?? 60_000);
}

@Injectable()
export class AuthCookieService {
  constructor(private readonly config: ConfigService) {}

  getAccessCookieName(): string {
    return this.config.get<string>('ACCESS_TOKEN_COOKIE', 'carry_access');
  }

  getRefreshCookieName(): string {
    return this.config.get<string>('REFRESH_TOKEN_COOKIE', 'carry_refresh');
  }

  private cookieOptions(maxAgeMs: number) {
    const raw = (this.config.get<string>('COOKIE_SAMESITE', 'lax') || 'lax').toLowerCase();
    const sameSite =
      raw === 'strict' ? 'strict' : raw === 'none' ? 'none' : 'lax';
    const secure =
      this.config.get<string>('COOKIE_SECURE') === 'true' ||
      this.config.get<string>('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure,
      sameSite: sameSite as 'lax' | 'strict' | 'none',
      path: '/',
      maxAge: maxAgeMs,
    };
  }

  setAuthCookies(res: Response, tokens: TokenPair): void {
    const accessMs = expiresInToMs(
      this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    );
    const refreshMs = expiresInToMs(
      this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    );
    res.cookie(
      this.getAccessCookieName(),
      tokens.accessToken,
      this.cookieOptions(accessMs),
    );
    res.cookie(
      this.getRefreshCookieName(),
      tokens.refreshToken,
      this.cookieOptions(refreshMs),
    );
  }

  clearAuthCookies(res: Response): void {
    const base = {
      path: '/',
      httpOnly: true,
      secure:
        this.config.get<string>('COOKIE_SECURE') === 'true' ||
        this.config.get<string>('NODE_ENV') === 'production',
      sameSite: (this.config.get<string>('COOKIE_SAMESITE', 'lax') === 'none'
        ? 'none'
        : this.config.get<string>('COOKIE_SAMESITE', 'lax') === 'strict'
          ? 'strict'
          : 'lax') as 'lax' | 'strict' | 'none',
    };
    res.clearCookie(this.getAccessCookieName(), base);
    res.clearCookie(this.getRefreshCookieName(), base);
  }
}
