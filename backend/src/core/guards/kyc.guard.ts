// backend/src/core/guards/kyc.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KycStatus } from '@prisma/client';

@Injectable()
export class KycGuard implements CanActivate {
  constructor(private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check if KYC is required from environment variable
    const requireKyc = this.configService.get<string>('REQUIRE_KYC', 'true') === 'true';

    // Skip KYC check if not required (e.g., in local development)
    if (!requireKyc) {
      return true;
    }

    if (user.kycStatus !== KycStatus.VERIFIED) {
      throw new ForbiddenException('KYC verification required');
    }

    return true;
  }
}
