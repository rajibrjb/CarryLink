// backend/src/modules/users/users.controller.ts
import { Controller, Get, Patch, Body, UseGuards, Request, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { DashboardService } from './services/dashboard.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly dashboardService: DashboardService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile' })
  getProfile(@Request() req) {
    return this.usersService.getProfile(req.user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  updateProfile(
    @Request() req,
    @Body() updateData: { fullName?: string; bio?: string; avatarUrl?: string },
  ) {
    return this.usersService.updateProfile(req.user.id, updateData);
  }

  @Get('me/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard stats' })
  getStats(@Request() req) {
    return this.dashboardService.getStats(req.user.id);
  }

  @Get('me/activity')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user activity feed' })
  @ApiResponse({ status: 200, description: 'Activity feed' })
  getActivity(@Request() req, @Query('limit') limit?: string) {
    const activityLimit = limit ? parseInt(limit) : 10;
    return this.dashboardService.getActivity(req.user.id, activityLimit);
  }

  @Get('me/earnings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user earnings data' })
  @ApiResponse({ status: 200, description: 'Earnings data' })
  getEarnings(@Request() req, @Query('period') period?: string) {
    const earningsPeriod = (period as 'week' | 'month' | 'year') || 'week';
    return this.dashboardService.getEarnings(req.user.id, earningsPeriod);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (public profile)' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }
}
