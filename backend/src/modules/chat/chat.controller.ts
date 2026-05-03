// backend/src/modules/chat/chat.controller.ts
import { Controller, Get, Param, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Get('jobs/:jobId/messages')
  async getJobMessages(@Param('jobId') jobId: string) {
    return this.chatService.getJobMessages(jobId);
  }

  @Get('jobs/:jobId/unread-count')
  async getJobUnreadCount(
    @Param('jobId') jobId: string,
    @Req() req: any,
  ) {
    const userId = req.user.sub;
    const count = await this.chatService.getJobUnreadCount(jobId, userId);
    return { count };
  }

  @Get('unread-count')
  async getTotalUnreadCount(@Req() req: any) {
    const userId = req.user.sub;
    const count = await this.chatService.getUnreadCount(userId);
    return { count };
  }
}
