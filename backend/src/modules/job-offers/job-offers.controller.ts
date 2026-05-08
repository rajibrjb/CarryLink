import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import {
  CreateJobOfferDto,
  RespondJobOfferDto,
  FindAllJobOffersDto,
} from '@carryspace/shared';
import { JobOffersService } from './job-offers.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { KycGuard } from '../../core/guards/kyc.guard';

@ApiTags('job-offers')
@Controller('job-offers')
export class JobOffersController {
  constructor(private readonly jobOffersService: JobOffersService) {}

  @Post()
  @UseGuards(JwtAuthGuard, KycGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new job offer (requires KYC)' })
  @ApiResponse({ status: 201, description: 'Job offer created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request or duplicate offer' })
  @ApiResponse({ status: 403, description: 'KYC verification required' })
  async create(
    @Request() req,
    @Body() createJobOfferDto: CreateJobOfferDto
  ) {
    const offer = await this.jobOffersService.create(req.user.id, createJobOfferDto);
    return { success: true, data: offer };
  }

  @Get('received')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get offers received by current user' })
  @ApiResponse({ status: 200, description: 'List of received offers' })
  async getReceived(@Request() req) {
    const offers = await this.jobOffersService.findReceived(req.user.id);
    return { success: true, data: offers };
  }

  @Get('sent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get offers sent by current user' })
  @ApiResponse({ status: 200, description: 'List of sent offers' })
  async getSent(@Request() req) {
    const offers = await this.jobOffersService.findSent(req.user.id);
    return { success: true, data: offers };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job offer by ID' })
  @ApiResponse({ status: 200, description: 'Job offer details' })
  @ApiResponse({ status: 404, description: 'Job offer not found' })
  async findOne(@Param('id') id: string) {
    const offer = await this.jobOffersService.findOne(id);
    return { success: true, data: offer };
  }

  @Post(':id/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accept a job offer (creates Job)' })
  @ApiResponse({ status: 200, description: 'Job offer accepted, Job created' })
  @ApiResponse({ status: 400, description: 'Invalid offer status or expired' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async accept(
    @Param('id') id: string,
    @Request() req,
    @Body() respondDto: RespondJobOfferDto
  ) {
    const job = await this.jobOffersService.accept(id, req.user.id, respondDto);
    return { success: true, data: job };
  }

  @Post(':id/reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject a job offer' })
  @ApiResponse({ status: 200, description: 'Job offer rejected' })
  @ApiResponse({ status: 400, description: 'Invalid offer status' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async reject(
    @Param('id') id: string,
    @Request() req,
    @Body() respondDto: RespondJobOfferDto
  ) {
    const offer = await this.jobOffersService.reject(id, req.user.id, respondDto);
    return { success: true, data: offer };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Withdraw a job offer' })
  @ApiResponse({ status: 200, description: 'Job offer withdrawn' })
  @ApiResponse({ status: 400, description: 'Invalid offer status' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async withdraw(
    @Param('id') id: string,
    @Request() req
  ) {
    const offer = await this.jobOffersService.withdraw(id, req.user.id);
    return { success: true, data: offer };
  }
}
