// backend/src/modules/users/users.controller.ts
import { Controller, Get, Post, Patch, Body, UseGuards, Request, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { DashboardService } from './services/dashboard.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { BaseController } from '../../core/controllers/base.controller';
import { SubmitKYCDto } from './dto/submit-kyc.dto';

@ApiTags('users')
@Controller('users')
export class UsersController extends BaseController {
  constructor(
    private readonly usersService: UsersService,
    private readonly dashboardService: DashboardService,
  ) {
    super();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile' })
  async getProfile(@Request() req) {
    const profile = await this.usersService.getProfile(req.user.id);
    return this.success(profile);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  async updateProfile(
    @Request() req,
    @Body() updateData: { fullName?: string; bio?: string; avatarUrl?: string },
  ) {
    const profile = await this.usersService.updateProfile(req.user.id, updateData);
    return this.success(profile);
  }

  @Get('me/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard stats' })
  async getStats(@Request() req) {
    const stats = await this.dashboardService.getStats(req.user.id);
    return this.success(stats);
  }

  @Get('me/activity')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user activity feed' })
  @ApiResponse({ status: 200, description: 'Activity feed' })
  async getActivity(@Request() req, @Query('limit') limit?: string) {
    const activityLimit = limit ? parseInt(limit) : 10;
    const activity = await this.dashboardService.getActivity(req.user.id, activityLimit);
    return this.success(activity);
  }

  @Get('me/earnings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user earnings data' })
  @ApiResponse({ status: 200, description: 'Earnings data' })
  async getEarnings(@Request() req, @Query('period') period?: string) {
    const earningsPeriod = (period as 'week' | 'month' | 'year') || 'week';
    const earnings = await this.dashboardService.getEarnings(req.user.id, earningsPeriod);
    return this.success(earnings);
  }

  @Post('me/kyc')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit KYC verification data' })
  @ApiResponse({ status: 200, description: 'KYC submitted successfully' })
  @ApiResponse({ status: 400, description: 'Invalid KYC data' })
  async submitKYC(@Request() req, @Body() kycData: SubmitKYCDto) {
    const result = await this.usersService.submitKYC(req.user.id, kycData);
    return this.success(result);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (public profile)' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('id') id: string) {
    const user = await this.usersService.findOne(id);
    return this.success(user);
  }
}
