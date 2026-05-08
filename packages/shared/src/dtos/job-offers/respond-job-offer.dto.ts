import { IsOptional, IsString } from 'class-validator';

export class RespondJobOfferDto {
  @IsOptional()
  @IsString()
  message?: string;
}
