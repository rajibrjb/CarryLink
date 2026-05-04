import { IsString, IsOptional } from 'class-validator';

export class JobActionDto {
  @IsOptional()
  @IsString()
  photo?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
