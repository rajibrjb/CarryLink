import { IsString, IsNumber, IsDate, IsOptional, IsArray, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateRequestDto {
  @IsOptional()
  @IsString()
  pickupCity?: string;

  @IsOptional()
  @IsString()
  pickupCountry?: string;

  @IsOptional()
  @IsString()
  pickupAddress?: string;

  @IsOptional()
  @IsNumber()
  pickupLat?: number;

  @IsOptional()
  @IsNumber()
  pickupLng?: number;

  @IsOptional()
  @IsString()
  dropoffCity?: string;

  @IsOptional()
  @IsString()
  dropoffCountry?: string;

  @IsOptional()
  @IsString()
  dropoffAddress?: string;

  @IsOptional()
  @IsNumber()
  dropoffLat?: number;

  @IsOptional()
  @IsNumber()
  dropoffLng?: number;

  @IsOptional()
  @IsString()
  itemTitle?: string;

  @IsOptional()
  @IsString()
  itemDescription?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  itemPhotos?: string[];

  @IsOptional()
  @IsString()
  itemCategory?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  weightKg?: number;

  @IsOptional()
  dimensionsCm?: any;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  neededBy?: Date;

  @IsOptional()
  @IsBoolean()
  isFragile?: boolean;
}
