// backend/src/modules/requests/dto/create-request.dto.ts
import { IsString, IsNumber, IsDate, IsOptional, IsArray, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRequestDto {
  @IsString()
  pickupCity: string;

  @IsString()
  pickupCountry: string;

  @IsOptional()
  @IsString()
  pickupAddress?: string;

  @IsOptional()
  @IsNumber()
  pickupLat?: number;

  @IsOptional()
  @IsNumber()
  pickupLng?: number;

  @IsString()
  dropoffCity: string;

  @IsString()
  dropoffCountry: string;

  @IsOptional()
  @IsString()
  dropoffAddress?: string;

  @IsOptional()
  @IsNumber()
  dropoffLat?: number;

  @IsOptional()
  @IsNumber()
  dropoffLng?: number;

  @IsString()
  itemTitle: string;

  @IsOptional()
  @IsString()
  itemDescription?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  itemPhotos?: string[];

  @IsString()
  itemCategory: string;

  @IsNumber()
  @Min(0.1)
  weightKg: number;

  @IsOptional()
  dimensionsCm?: any; // JSON field

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsDate()
  @Type(() => Date)
  neededBy: Date;

  @IsOptional()
  @IsBoolean()
  isFragile?: boolean;
}
