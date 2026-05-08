import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { IUserRepository } from '../../users/interfaces/user-repository.interface';

@Injectable()
export class UserValidationService {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
  ) {}

  async validateUserActive(userId: string): Promise<boolean> {
    const user = await this.userRepository.findOne(userId);

    if (!user) {
      throw new UnauthorizedException('User is not active');
    }

    return true;
  }

  async getUserForAuth(userId: string) {
    const user = await this.userRepository.findOne(userId);

    if (!user) {
      throw new UnauthorizedException('Invalid user');
    }

    return user;
  }
}
