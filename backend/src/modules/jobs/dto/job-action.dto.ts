// backend/src/modules/jobs/dto/job-action.dto.ts
import { IsString, IsOptional } from 'class-validator';

export class JobActionDto {
  @IsOptional()
  @IsString()
  photo?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
