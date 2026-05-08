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
import { CreateRequestDto, UpdateRequestDto, FindAllRequestsDto } from '@carryspace/shared';
import { RequestsService } from './requests.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { KycGuard } from '../../core/guards/kyc.guard';
import { BaseController } from '../../core/controllers/base.controller';

@ApiTags('requests')
@Controller('requests')
export class RequestsController extends BaseController {
  constructor(private readonly requestsService: RequestsService) {
    super();
  }

  @Post()
  @UseGuards(JwtAuthGuard, KycGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new delivery request (requires KYC)' })
  @ApiResponse({ status: 201, description: 'Request created successfully' })
  @ApiResponse({ status: 403, description: 'KYC verification required' })
  async create(@Request() req, @Body() createRequestDto: CreateRequestDto) {
    const request = await this.requestsService.create(req.user.id, createRequestDto);
    return this.success(request);
  }

  @Get()
  @ApiOperation({ summary: 'Get all requests with pagination, filtering, and sorting' })
  @ApiResponse({ status: 200, description: 'Paginated list of requests' })
  async findAll(@Query() query: FindAllRequestsDto) {
    const { page = 1, limit = 10, sortBy, sortOrder, ...filters } = query;

    const result = await this.requestsService.findAllPaginated(
      page,
      limit,
      filters,
      { sortBy, sortOrder }
    );

    return this.successPaginated(result.data, result.page, result.limit, result.total);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user requests' })
  @ApiResponse({ status: 200, description: 'User requests' })
  async findMyRequests(@Request() req) {
    const requests = await this.requestsService.findByUser(req.user.id);
    return this.success(requests);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get request by ID' })
  @ApiResponse({ status: 200, description: 'Request details' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async findOne(@Param('id') id: string) {
    const request = await this.requestsService.findOne(id);
    return this.success(request);
  }

  @Get(':id/matches')
  @ApiOperation({ summary: 'Find matching trips for this request' })
  @ApiResponse({ status: 200, description: 'List of matching trips sorted by score' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async findMatches(@Param('id') id: string) {
    const matches = await this.requestsService.findMatchingTrips(id);
    return this.success(matches);
  }

  @Get(':id/jobs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all job offers for this request' })
  @ApiResponse({ status: 200, description: 'List of job offers' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async getRequestJobs(@Param('id') id: string, @Request() req) {
    const jobs = await this.requestsService.getRequestJobs(id, req.user.id);
    return this.success(jobs);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update request (owner only)' })
  @ApiResponse({ status: 200, description: 'Request updated' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async update(
    @Param('id') id: string,
    @Request() req,
    @Body() updateRequestDto: UpdateRequestDto,
  ) {
    const request = await this.requestsService.update(id, req.user.id, updateRequestDto);
    return this.success(request);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete request (owner only)' })
  @ApiResponse({ status: 200, description: 'Request deleted' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async remove(@Param('id') id: string, @Request() req) {
    const request = await this.requestsService.remove(id, req.user.id);
    return this.success(request);
  }
}
