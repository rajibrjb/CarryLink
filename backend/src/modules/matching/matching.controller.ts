// backend/src/modules/matching/matching.controller.ts
import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RecommendationService } from './services/recommendation.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@ApiTags('matching')
@Controller('matching')
export class MatchingController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Get('recommendations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get recommended matches for user' })
  @ApiResponse({ status: 200, description: 'List of recommended matches' })
  async getRecommendations(@Request() req, @Query('limit') limit?: string) {
    const recommendationLimit = limit ? parseInt(limit) : 5;
    return this.recommendationService.getRecommendations(req.user.id, recommendationLimit);
  }
}
