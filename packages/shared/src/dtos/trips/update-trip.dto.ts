import { IsString, IsNumber, IsDate, IsOptional, IsArray, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateTripDto {
  @IsOptional()
  @IsString()
  originCity?: string;

  @IsOptional()
  @IsString()
  originCountry?: string;

  @IsOptional()
  @IsNumber()
  originLat?: number;

  @IsOptional()
  @IsNumber()
  originLng?: number;

  @IsOptional()
  @IsString()
  destCity?: string;

  @IsOptional()
  @IsString()
  destCountry?: string;

  @IsOptional()
  @IsNumber()
  destLat?: number;

  @IsOptional()
  @IsNumber()
  destLng?: number;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  departureDate?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  arrivalDate?: Date;

  @IsOptional()
  @IsString()
  transportType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  capacityKg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  pricePerKg?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  luggagePhotos?: string[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  blockedCategories?: string[];
}
