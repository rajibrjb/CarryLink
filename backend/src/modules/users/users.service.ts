// backend/src/modules/users/users.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        kycStatus: true,
        rating: true,
        totalReviews: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getProfile(userId: string) {
    return this.findOne(userId);
  }

  async updateProfile(userId: string, data: { fullName?: string; bio?: string; avatarUrl?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        kycStatus: true,
        rating: true,
        totalReviews: true,
        createdAt: true,
      },
    });
  }

  async updateRating(userId: string, newRating: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { rating: true, totalReviews: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Calculate new average rating
    const currentTotal = user.rating * user.totalReviews;
    const newTotal = currentTotal + newRating;
    const newTotalReviews = user.totalReviews + 1;
    const newAverageRating = newTotal / newTotalReviews;

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        rating: Math.round(newAverageRating * 100) / 100, // Round to 2 decimals
        totalReviews: newTotalReviews,
      },
    });
  }
}
