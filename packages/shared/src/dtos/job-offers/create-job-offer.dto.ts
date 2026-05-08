import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateJobOfferDto {
  @IsString()
  tripId: string;

  @IsString()
  requestId: string;

  @IsNumber()
  @Min(0)
  proposedPrice: number;

  @IsOptional()
  @IsString()
  message?: string;
}
