// backend/src/modules/requests/requests.controller.ts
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
import { RequestsService } from './requests.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { KycGuard } from '../../core/guards/kyc.guard';
import { RequestStatus } from '@prisma/client';

@ApiTags('requests')
@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, KycGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new delivery request (requires KYC)' })
  @ApiResponse({ status: 201, description: 'Request created successfully' })
  @ApiResponse({ status: 403, description: 'KYC verification required' })
  create(@Request() req, @Body() createRequestDto: CreateRequestDto) {
    return this.requestsService.create(req.user.id, createRequestDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all requests with optional filters' })
  @ApiResponse({ status: 200, description: 'List of requests' })
  findAll(
    @Query('pickupCity') pickupCity?: string,
    @Query('dropoffCity') dropoffCity?: string,
    @Query('status') status?: RequestStatus,
  ) {
    return this.requestsService.findAll({ pickupCity, dropoffCity, status });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user requests' })
  @ApiResponse({ status: 200, description: 'User requests' })
  findMyRequests(@Request() req) {
    return this.requestsService.findByUser(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get request by ID' })
  @ApiResponse({ status: 200, description: 'Request details' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  findOne(@Param('id') id: string) {
    return this.requestsService.findOne(id);
  }

  @Get(':id/matches')
  @ApiOperation({ summary: 'Find matching trips for this request' })
  @ApiResponse({ status: 200, description: 'List of matching trips sorted by score' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  findMatches(@Param('id') id: string) {
    return this.requestsService.findMatchingTrips(id);
  }

  @Get(':id/jobs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all job offers for this request' })
  @ApiResponse({ status: 200, description: 'List of job offers' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  getRequestJobs(@Param('id') id: string, @Request() req) {
    return this.requestsService.getRequestJobs(id, req.user.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update request (owner only)' })
  @ApiResponse({ status: 200, description: 'Request updated' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() updateRequestDto: UpdateRequestDto,
  ) {
    return this.requestsService.update(id, req.user.id, updateRequestDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete request (owner only)' })
  @ApiResponse({ status: 200, description: 'Request deleted' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  remove(@Param('id') id: string, @Request() req) {
    return this.requestsService.remove(id, req.user.id);
  }
}
