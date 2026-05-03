// backend/src/modules/trips/trips.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TripsService } from './trips.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripDto } from './dto/update-trip.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { KycGuard } from '../../core/guards/kyc.guard';
import { TripStatus } from '@prisma/client';

@ApiTags('trips')
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, KycGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new trip (requires KYC)' })
  @ApiResponse({ status: 201, description: 'Trip created successfully' })
  @ApiResponse({ status: 403, description: 'KYC verification required' })
  create(@Request() req, @Body() createTripDto: CreateTripDto) {
    return this.tripsService.create(req.user.id, createTripDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all trips with optional filters' })
  @ApiResponse({ status: 200, description: 'List of trips' })
  findAll(
    @Query('originCity') originCity?: string,
    @Query('destCity') destCity?: string,
    @Query('status') status?: TripStatus,
  ) {
    return this.tripsService.findAll({ originCity, destCity, status });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user trips' })
  @ApiResponse({ status: 200, description: 'User trips' })
  findMyTrips(@Request() req) {
    return this.tripsService.findByUser(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get trip by ID' })
  @ApiResponse({ status: 200, description: 'Trip details' })
  @ApiResponse({ status: 404, description: 'Trip not found' })
  findOne(@Param('id') id: string) {
    return this.tripsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update trip (owner only)' })
  @ApiResponse({ status: 200, description: 'Trip updated' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  update(@Param('id') id: string, @Request() req, @Body() updateTripDto: UpdateTripDto) {
    return this.tripsService.update(id, req.user.id, updateTripDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete trip (owner only)' })
  @ApiResponse({ status: 200, description: 'Trip deleted' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  remove(@Param('id') id: string, @Request() req) {
    return this.tripsService.remove(id, req.user.id);
  }
}
