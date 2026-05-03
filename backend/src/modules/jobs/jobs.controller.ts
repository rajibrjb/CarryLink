// backend/src/modules/jobs/jobs.controller.ts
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
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { JobActionDto } from './dto/job-action.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@ApiTags('jobs')
@Controller('jobs')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new job (traveler accepts request)' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  create(@Request() req, @Body() createJobDto: CreateJobDto) {
    return this.jobsService.create(req.user.id, createJobDto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user jobs' })
  @ApiResponse({ status: 200, description: 'List of user jobs' })
  findUserJobs(@Request() req) {
    return this.jobsService.findUserJobs(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job by ID' })
  @ApiResponse({ status: 200, description: 'Job details' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Sender accepts the job offer' })
  accept(@Param('id') id: string, @Request() req) {
    return this.jobsService.transition(id, req.user.id, 'accept');
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Sender rejects the job offer' })
  reject(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    return this.jobsService.rejectJob(id, req.user.id, data?.reason);
  }

  @Post(':id/pay')
  @ApiOperation({ summary: 'Sender pays for the job' })
  pay(@Param('id') id: string, @Request() req) {
    return this.jobsService.transition(id, req.user.id, 'pay');
  }

  @Post(':id/pickup')
  @ApiOperation({ summary: 'Traveler confirms pickup with photo' })
  pickup(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    return this.jobsService.transition(id, req.user.id, 'pickup', data);
  }

  @Post(':id/transit')
  @ApiOperation({ summary: 'Traveler marks item as in transit' })
  transit(@Param('id') id: string, @Request() req) {
    return this.jobsService.transition(id, req.user.id, 'transit');
  }

  @Post(':id/deliver')
  @ApiOperation({ summary: 'Traveler confirms delivery with photo' })
  deliver(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    return this.jobsService.transition(id, req.user.id, 'deliver', data);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Sender confirms completion' })
  complete(@Param('id') id: string, @Request() req) {
    return this.jobsService.transition(id, req.user.id, 'complete');
  }

  @Post(':id/dispute')
  @ApiOperation({ summary: 'Either party raises a dispute' })
  dispute(@Param('id') id: string, @Request() req, @Body() data: JobActionDto) {
    return this.jobsService.transition(id, req.user.id, 'dispute', data);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel job (only before payment)' })
  cancel(@Param('id') id: string, @Request() req) {
    return this.jobsService.transition(id, req.user.id, 'cancel');
  }
}
