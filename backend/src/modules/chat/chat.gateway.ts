// backend/src/modules/chat/chat.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;
      if (!token) {
        this.logger.warn(`Client ${client.id} connected without token`);
        client.disconnect();
        return;
      }
      const payload = await this.jwtService.verifyAsync(token);
      client.data.userId = payload.sub;
      this.logger.log(`Client ${client.id} connected for user ${client.data.userId}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_job')
  async handleJoinJob(
    @MessageBody() data: { jobId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`job:${data.jobId}`);
    this.logger.log(`User ${data.userId} joined job ${data.jobId}`);

    // Load existing messages
    const messages = await this.chatService.getJobMessages(data.jobId);
    client.emit('message_history', messages);

    return { success: true };
  }

  @SubscribeMessage('leave_job')
  handleLeaveJob(
    @MessageBody() data: { jobId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`job:${data.jobId}`);
    this.logger.log(`User ${data.userId} left job ${data.jobId}`);
    return { success: true };
  }

  @SubscribeMessage('send_message')
  async handleMessage(
    @MessageBody() data: { jobId: string; senderId: string; body: string },
    @ConnectedSocket() client: Socket,
  ) {
    // Save message to database
    const message = await this.chatService.createMessage(
      data.jobId,
      data.senderId,
      data.body,
    );

    // Broadcast to all clients in the job room
    this.server.to(`job:${data.jobId}`).emit('message_received', message);

    return { success: true, messageId: message.id };
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @MessageBody() data: { jobId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    await this.chatService.markJobMessagesAsRead(data.jobId, data.userId);
    return { success: true };
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { jobId: string; userId: string; isTyping: boolean },
  ) {
    // Broadcast typing indicator to job room (except sender)
    this.server.to(`job:${data.jobId}`).emit('user_typing', {
      userId: data.userId,
      isTyping: data.isTyping,
    });
  }
}
