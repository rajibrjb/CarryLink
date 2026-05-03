// backend/src/modules/jobs/dto/create-job.dto.ts
import { IsString, IsNumber, Min } from 'class-validator';

export class CreateJobDto {
  @IsString()
  tripId: string;

  @IsString()
  requestId: string;

  @IsNumber()
  @Min(0)
  agreedPrice: number;
}
