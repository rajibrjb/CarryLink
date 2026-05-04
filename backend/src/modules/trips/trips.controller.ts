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
import { CreateTripDto, UpdateTripDto } from '@carryspace/shared';
import { TripsService } from './trips.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { KycGuard } from '../../core/guards/kyc.guard';
import { BaseController } from '../../core/controllers/base.controller';
import { TripStatus } from '@prisma/client';

@ApiTags('trips')
@Controller('trips')
export class TripsController extends BaseController {
  constructor(private readonly tripsService: TripsService) {
    super();
  }

  @Post()
  @UseGuards(JwtAuthGuard, KycGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new trip (requires KYC)' })
  @ApiResponse({ status: 201, description: 'Trip created successfully' })
  @ApiResponse({ status: 403, description: 'KYC verification required' })
  async create(@Request() req, @Body() createTripDto: CreateTripDto) {
    const trip = await this.tripsService.create(req.user.id, createTripDto);
    return this.success(trip);
  }

  @Get()
  @ApiOperation({ summary: 'Get all trips with optional filters' })
  @ApiResponse({ status: 200, description: 'List of trips' })
  async findAll(
    @Query('originCity') originCity?: string,
    @Query('destCity') destCity?: string,
    @Query('status') status?: TripStatus,
  ) {
    const trips = await this.tripsService.findAll({ originCity, destCity, status });
    return this.success(trips);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user trips' })
  @ApiResponse({ status: 200, description: 'User trips' })
  async findMyTrips(@Request() req) {
    const trips = await this.tripsService.findByUser(req.user.id);
    return this.success(trips);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get trip by ID' })
  @ApiResponse({ status: 200, description: 'Trip details' })
  @ApiResponse({ status: 404, description: 'Trip not found' })
  async findOne(@Param('id') id: string) {
    const trip = await this.tripsService.findOne(id);
    return this.success(trip);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update trip (owner only)' })
  @ApiResponse({ status: 200, description: 'Trip updated' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async update(@Param('id') id: string, @Request() req, @Body() updateTripDto: UpdateTripDto) {
    const trip = await this.tripsService.update(id, req.user.id, updateTripDto);
    return this.success(trip);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete trip (owner only)' })
  @ApiResponse({ status: 200, description: 'Trip deleted' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async remove(@Param('id') id: string, @Request() req) {
    const trip = await this.tripsService.remove(id, req.user.id);
    return this.success(trip);
  }
}
