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
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';

const DEFAULT_FRONTEND_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

@WebSocketGateway({
  cors: {
    origin: (() => {
      const frontendUrl = process.env.FRONTEND_URL;
      const origins = frontendUrl
        ? [...DEFAULT_FRONTEND_ORIGINS, frontendUrl]
        : [...DEFAULT_FRONTEND_ORIGINS];
      return Array.from(new Set(origins));
    })(),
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
    private config: ConfigService,
  ) {}

  private parseCookies(header: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const part of header.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) {
        try {
          out[k] = decodeURIComponent(v);
        } catch {
          out[k] = v;
        }
      }
    }
    return out;
  }

  private extractAccessToken(client: Socket): string | undefined {
    const name = this.config.get<string>('ACCESS_TOKEN_COOKIE', 'carry_access');
    const cookieHeader = client.handshake.headers.cookie;
    if (cookieHeader) {
      const parsed = this.parseCookies(cookieHeader);
      if (parsed[name]) return parsed[name];
    }
    const authToken = client.handshake.auth?.token;
    return typeof authToken === 'string' && authToken.length > 0
      ? authToken
      : undefined;
  }

  async handleConnection(client: Socket) {
    try {
      const token = this.extractAccessToken(client);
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
