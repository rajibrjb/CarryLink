import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JobActionDto } from '@carryspace/shared';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { BaseController } from '../../core/controllers/base.controller';

@ApiTags('jobs')
@Controller('jobs')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobsController extends BaseController {
  constructor(private readonly jobsService: JobsService) {
    super();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new job (traveler accepts request)' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  async create(@Request() req, @Body() createJobDto: CreateJobDto) {
    const job = await this.jobsService.create(req.user.id, createJobDto);
    return this.success(job);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user jobs' })
  @ApiResponse({ status: 200, description: 'List of user jobs' })
  async findUserJobs(@Request() req) {
    const jobs = await this.jobsService.findUserJobs(req.user.id);
    return this.success(jobs);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job by ID' })
  @ApiResponse({ status: 200, description: 'Job details' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async findOne(@Param('id') id: string) {
    const job = await this.jobsService.findOne(id);
    return this.success(job);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Sender accepts the job offer' })
  async accept(@Param('id') id: string, @Request() req) {
    const job = await this.jobsService.transition(id, req.user.id, 'accept');
    return this.success(job);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Sender rejects the job offer' })
  async reject(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    const job = await this.jobsService.rejectJob(id, req.user.id, data?.reason);
    return this.success(job);
  }

  @Post(':id/pay')
  @ApiOperation({ summary: 'Sender pays for the job' })
  async pay(@Param('id') id: string, @Request() req) {
    const job = await this.jobsService.transition(id, req.user.id, 'pay');
    return this.success(job);
  }

  @Post(':id/pickup')
  @ApiOperation({ summary: 'Traveler confirms pickup with photo' })
  async pickup(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    const job = await this.jobsService.transition(id, req.user.id, 'pickup', data);
    return this.success(job);
  }

  @Post(':id/transit')
  @ApiOperation({ summary: 'Traveler marks item as in transit' })
  async transit(@Param('id') id: string, @Request() req) {
    const job = await this.jobsService.transition(id, req.user.id, 'transit');
    return this.success(job);
  }

  @Post(':id/deliver')
  @ApiOperation({ summary: 'Traveler confirms delivery with photo' })
  async deliver(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    const job = await this.jobsService.transition(id, req.user.id, 'deliver', data);
    return this.success(job);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Sender confirms completion' })
  async complete(@Param('id') id: string, @Request() req) {
    const job = await this.jobsService.transition(id, req.user.id, 'complete');
    return this.success(job);
  }

  @Post(':id/dispute')
  @ApiOperation({ summary: 'Either party raises a dispute' })
  async dispute(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    const job = await this.jobsService.transition(id, req.user.id, 'dispute', data);
    return this.success(job);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel job (only before payment)' })
  async cancel(@Param('id') id: string, @Request() req) {
    const job = await this.jobsService.transition(id, req.user.id, 'cancel');
    return this.success(job);
  }
}
