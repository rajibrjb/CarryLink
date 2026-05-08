import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

export const DEFAULT_ACCESS_COOKIE = 'carry_access';
export const DEFAULT_REFRESH_COOKIE = 'carry_refresh';

export function configureIntegrationApp(app: INestApplication): void {
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
}

export function getSetCookieHeader(res: {
  headers: Record<string, unknown>;
}): string[] {
  const raw = res.headers['set-cookie'];
  if (!raw) return [];
  return Array.isArray(raw) ? raw.map(String) : [String(raw)];
}

export function getCookieValueFromResponse(
  res: { headers: Record<string, unknown> },
  name: string,
): string | undefined {
  for (const line of getSetCookieHeader(res)) {
    const m = new RegExp(`(?:^|; )${name}=([^;]+)`).exec(line);
    if (m) return decodeURIComponent(m[1]);
  }
  return undefined;
}
