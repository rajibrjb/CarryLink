import { IsString, IsNotEmpty, IsDateString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubmitKYCDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: '1990-01-15' })
  @IsDateString()
  @IsNotEmpty()
  dateOfBirth: string;

  @ApiProperty({ example: '+1234567890' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ example: '123 Main St, Apt 4B' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'New York' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'United States' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ example: '10001' })
  @IsString()
  @IsNotEmpty()
  postalCode: string;

  @ApiProperty({ example: 'passport', description: 'Type of ID document (passport, drivers_license, national_id)' })
  @IsString()
  @IsNotEmpty()
  idType: string;

  @ApiPropertyOptional({ example: 'https://storage.example.com/kyc/id-front.jpg' })
  @IsString()
  @IsOptional()
  idDocumentUrl?: string;

  @ApiPropertyOptional({ example: 'https://storage.example.com/kyc/proof-address.pdf' })
  @IsString()
  @IsOptional()
  proofOfAddressUrl?: string;

  @ApiPropertyOptional({ example: 'https://storage.example.com/kyc/selfie.jpg' })
  @IsString()
  @IsOptional()
  selfiePhotoUrl?: string;
}
