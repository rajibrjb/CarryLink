import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  IUserRepository,
  UserProfile,
  UserRatingData,
} from '../interfaces/user-repository.interface';

const USER_PROFILE_SELECT = {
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
};

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string): Promise<UserProfile | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: USER_PROFILE_SELECT,
    });
  }

  async updateProfile(
    userId: string,
    data: { fullName?: string; bio?: string; avatarUrl?: string },
  ): Promise<UserProfile> {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: USER_PROFILE_SELECT,
    });
  }

  async findForRatingUpdate(userId: string): Promise<UserRatingData | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { rating: true, totalReviews: true },
    });
  }

  async updateRating(
    userId: string,
    rating: number,
    totalReviews: number,
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { rating, totalReviews },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    phone?: string;
  }): Promise<User> {
    return this.prisma.user.create({
      data,
    });
  }

  async findForValidation(email: string): Promise<(User & { passwordHash: string }) | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        kycStatus: true,
        kycProviderRef: true,
        rating: true,
        totalReviews: true,
        isActive: true,
        stripeAccountId: true,
        createdAt: true,
        updatedAt: true,
      },
    }) as Promise<(User & { passwordHash: string }) | null>;
  }

  async updateKYCStatus(
    userId: string,
    kycProviderRef: string,
  ): Promise<UserProfile> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        kycProviderRef,
        kycStatus: 'PENDING',
      },
      select: USER_PROFILE_SELECT,
    });
  }
}
