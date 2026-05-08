// backend/src/modules/auth/dto/refresh.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class RefreshDto {
  /** Optional when refresh token is sent via HTTP-only cookie */
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
