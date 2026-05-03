export interface TokenPayload {
  sub: string;
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenService {
  verifyRefreshToken(token: string): Promise<TokenPayload>;
  generateTokenPair(userId: string, email: string): Promise<TokenPair>;
}
