// backend/src/modules/auth/auth.service.ts
import { Injectable, UnauthorizedException, ConflictException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IUserRepository } from '../users/interfaces/user-repository.interface';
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
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
    private jwt: JwtService,
    private tokenService: TokenService,
    private userValidation: UserValidationService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenResponse> {
    // Check if user already exists
    const existing = await this.userRepository.findByEmail(dto.email);

    if (existing) {
      throw new ConflictException('Email already registered');
    }

    // Hash password (business logic stays in service)
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // Create user
    const user = await this.userRepository.create({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      phone: dto.phone,
    });

    // Generate tokens
    return await this.signTokens(user.id, user.email);
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    // Find user with password hash
    const user = await this.userRepository.findForValidation(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password (business logic stays in service)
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
