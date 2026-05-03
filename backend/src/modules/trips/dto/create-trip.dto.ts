// backend/src/modules/trips/dto/create-trip.dto.ts
import { IsString, IsNumber, IsDate, IsOptional, IsArray, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTripDto {
  @IsString()
  originCity: string;

  @IsString()
  originCountry: string;

  @IsOptional()
  @IsNumber()
  originLat?: number;

  @IsOptional()
  @IsNumber()
  originLng?: number;

  @IsString()
  destCity: string;

  @IsString()
  destCountry: string;

  @IsOptional()
  @IsNumber()
  destLat?: number;

  @IsOptional()
  @IsNumber()
  destLng?: number;

  @IsDate()
  @Type(() => Date)
  departureDate: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  arrivalDate?: Date;

  @IsOptional()
  @IsString()
  transportType?: string;

  @IsNumber()
  @Min(0.1)
  capacityKg: number;

  @IsNumber()
  @Min(0)
  pricePerKg: number;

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
