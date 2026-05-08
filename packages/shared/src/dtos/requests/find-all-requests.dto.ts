import { IsOptional, IsString, IsEnum } from 'class-validator';
import { PaginationDto, SortOrder } from '../common/pagination.dto';

export enum RequestSortBy {
  NEEDED_BY = 'neededBy',
  BUDGET = 'budget',
  CREATED_AT = 'createdAt',
  WEIGHT_KG = 'weightKg',
}

export enum RequestStatus {
  OPEN = 'OPEN',
  MATCHED = 'MATCHED',
  PAID = 'PAID',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class FindAllRequestsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  pickupCity?: string;

  @IsOptional()
  @IsString()
  dropoffCity?: string;

  @IsOptional()
  @IsEnum(RequestStatus)
  status?: RequestStatus;

  @IsOptional()
  @IsEnum(RequestSortBy)
  sortBy?: RequestSortBy = RequestSortBy.NEEDED_BY;

  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder = SortOrder.ASC;
}
