// backend/src/modules/users/users.service.ts
import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { IUserRepository } from './interfaces/user-repository.interface';
import { SubmitKYCDto } from './dto/submit-kyc.dto';

@Injectable()
export class UsersService {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
  ) {}

  async findOne(id: string) {
    const user = await this.userRepository.findOne(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getProfile(userId: string) {
    return this.findOne(userId);
  }

  async updateProfile(userId: string, data: { fullName?: string; bio?: string; avatarUrl?: string }) {
    return this.userRepository.updateProfile(userId, data);
  }

  async updateRating(userId: string, newRating: number) {
    const user = await this.userRepository.findForRatingUpdate(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Calculate new average rating (business logic stays in service)
    const currentTotal = user.rating * user.totalReviews;
    const newTotal = currentTotal + newRating;
    const newTotalReviews = user.totalReviews + 1;
    const newAverageRating = newTotal / newTotalReviews;

    return this.userRepository.updateRating(
      userId,
      Math.round(newAverageRating * 100) / 100, // Round to 2 decimals
      newTotalReviews,
    );
  }

  async submitKYC(userId: string, kycData: SubmitKYCDto) {
    // Verify user exists
    const user = await this.findOne(userId);

    // In production, this would:
    // 1. Validate KYC data format
    // 2. Send data to KYC provider (Stripe Identity, Onfido, etc.)
    // 3. Receive verification session ID from provider
    // 4. Store the session ID as kycProviderRef
    // 5. Provider webhook would later update kycStatus to VERIFIED or REJECTED

    // For now, generate a mock reference ID
    const kycProviderRef = `kyc_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    // Update user's KYC status to PENDING
    const updatedUser = await this.userRepository.updateKYCStatus(userId, kycProviderRef);

    return {
      message: 'KYC submission received successfully. Verification is in progress.',
      kycStatus: updatedUser.kycStatus,
      kycProviderRef,
      // In production, you might return additional data like:
      // - estimatedVerificationTime
      // - requiredDocuments status
      // - nextSteps
    };
  }
}
