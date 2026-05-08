// backend/src/modules/reviews/reviews.controller.ts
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
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { BaseController } from '../../core/controllers/base.controller';

@ApiTags('reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController extends BaseController {
  constructor(private readonly reviewsService: ReviewsService) {
    super();
  }

  @Post()
  @ApiOperation({ summary: 'Create a review for a completed job' })
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  @ApiResponse({ status: 400, description: 'Job not completed or invalid' })
  @ApiResponse({ status: 409, description: 'Review already exists' })
  async create(@Request() req, @Body() createReviewDto: CreateReviewDto) {
    const review = await this.reviewsService.create(req.user.id, createReviewDto);
    return this.success(review);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get reviews for a user' })
  @ApiResponse({ status: 200, description: 'User reviews' })
  async findByUser(@Param('userId') userId: string) {
    const reviews = await this.reviewsService.findByUser(userId);
    return this.success(reviews);
  }

  @Get('job/:jobId')
  @ApiOperation({ summary: 'Get review for a job' })
  @ApiResponse({ status: 200, description: 'Job review' })
  async findByJob(@Param('jobId') jobId: string) {
    const review = await this.reviewsService.findByJob(jobId);
    return this.success(review);
  }
}
