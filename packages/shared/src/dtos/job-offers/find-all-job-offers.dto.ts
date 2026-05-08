import { IsOptional, IsString, IsEnum } from 'class-validator';
import { PaginationDto, SortOrder } from '../common/pagination.dto';

export enum JobOfferStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
  WITHDRAWN = 'WITHDRAWN',
}

export enum JobOfferSortBy {
  CREATED_AT = 'createdAt',
  PROPOSED_PRICE = 'proposedPrice',
  EXPIRES_AT = 'expiresAt',
}

export enum JobOfferInitiatorType {
  TRAVELER = 'TRAVELER',
  SENDER = 'SENDER',
}

export class FindAllJobOffersDto extends PaginationDto {
  @IsOptional()
  @IsString()
  tripId?: string;

  @IsOptional()
  @IsString()
  requestId?: string;

  @IsOptional()
  @IsEnum(JobOfferStatus)
  status?: JobOfferStatus;

  @IsOptional()
  @IsEnum(JobOfferSortBy)
  sortBy?: JobOfferSortBy = JobOfferSortBy.CREATED_AT;

  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder = SortOrder.DESC;
}
