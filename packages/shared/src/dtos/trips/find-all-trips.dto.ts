import { IsOptional, IsString, IsEnum } from 'class-validator';
import { PaginationDto, SortOrder } from '../common/pagination.dto';

export enum TripSortBy {
  DEPARTURE_DATE = 'departureDate',
  PRICE_PER_KG = 'pricePerKg',
  CREATED_AT = 'createdAt',
  REMAINING_KG = 'remainingKg',
}

export enum TripStatus {
  ACTIVE = 'ACTIVE',
  FULL = 'FULL',
  DEPARTED = 'DEPARTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class FindAllTripsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  originCity?: string;

  @IsOptional()
  @IsString()
  destCity?: string;

  @IsOptional()
  @IsEnum(TripStatus)
  status?: TripStatus;

  @IsOptional()
  @IsEnum(TripSortBy)
  sortBy?: TripSortBy = TripSortBy.DEPARTURE_DATE;

  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder = SortOrder.ASC;
}
