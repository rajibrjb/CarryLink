import { PrismaService } from '../../src/core/database/prisma.service';
import * as bcrypt from 'bcryptjs';

export async function seedTestUsers(prisma: PrismaService) {
  const passwordHash = await bcrypt.hash('Test1234!', 12);

  const traveler = await prisma.user.create({
    data: {
      email: 'traveler@test.com',
      fullName: 'Test Traveler',
      passwordHash,
      phone: '+1234567890',
      kycStatus: 'VERIFIED',
    },
  });

  const sender = await prisma.user.create({
    data: {
      email: 'sender@test.com',
      fullName: 'Test Sender',
      passwordHash,
      phone: '+0987654321',
      kycStatus: 'VERIFIED',
    },
  });

  return {
    traveler: 'mock_traveler_token', // In real implementation, generate JWT
    sender: 'mock_sender_token',
    travelerId: traveler.id,
    senderId: sender.id,
  };
}

export async function cleanupTestUsers(prisma: PrismaService) {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: ['traveler@test.com', 'sender@test.com'],
      },
    },
  });
}
