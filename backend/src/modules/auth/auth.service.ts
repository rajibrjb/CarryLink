// backend/src/modules/auth/auth.service.ts
import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../core/database/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { TokenService } from './services/token.service';
import { UserValidationService } from './services/user-validation.service';
import * as bcrypt from 'bcryptjs';

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private tokenService: TokenService,
    private userValidation: UserValidationService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenResponse> {
    // Check if user already exists
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException('Email already registered');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        phone: dto.phone,
      },
    });

    // Generate tokens
    return await this.signTokens(user.id, user.email);
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens
    return await this.signTokens(user.id, user.email);
  }

  private async signTokens(userId: string, email: string): Promise<TokenResponse> {
    return this.tokenService.generateTokenPair(userId, email);
  }

  async refreshTokens(refreshToken: string): Promise<TokenResponse> {
    // Verify token (delegated to TokenService)
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);

    // Validate user is active (delegated to UserValidationService)
    await this.userValidation.validateUserActive(payload.sub);

    // Generate new token pair with rotation
    return this.tokenService.generateTokenPair(payload.sub, payload.email);
  }
}
