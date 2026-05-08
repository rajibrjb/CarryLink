// backend/src/modules/notifications/notifications.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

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
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(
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
      if (!k) continue;
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
    return out;
  }

  private extractAccessToken(client: Socket): string | undefined {
    const cookieName =
      this.config.get<string>('ACCESS_TOKEN_COOKIE', 'carry_access');

    const cookieHeader = client.handshake.headers.cookie;
    if (cookieHeader) {
      const parsed = this.parseCookies(cookieHeader);
      if (parsed[cookieName]) return parsed[cookieName];
    }

    // Fallback for legacy clients/tests that still send token in auth payload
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

      // Verify JWT token
      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub;

      // Store userId in socket data
      client.data.userId = userId;

      this.logger.log(`Client ${client.id} connected for user ${userId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Connection error: ${errorMessage}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    this.logger.log(`Client ${client.id} disconnected (user: ${userId})`);
  }

  @SubscribeMessage('join_user')
  handleJoinUser(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string },
  ) {
    const authenticatedUserId = client.data.userId;

    // Ensure user can only join their own room
    if (data.userId !== authenticatedUserId) {
      this.logger.warn(
        `User ${authenticatedUserId} attempted to join room for user ${data.userId}`,
      );
      return;
    }

    const room = `user:${data.userId}`;
    client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);

    return { success: true, room };
  }

  // Emit notification to a specific user
  emitNotificationToUser(userId: string, notification: any) {
    const room = `user:${userId}`;
    this.server.to(room).emit('notification_received', notification);
    this.logger.log(`Notification emitted to room ${room}`);
  }

  // Emit to multiple users
  emitNotificationToUsers(userIds: string[], notification: any) {
    userIds.forEach((userId) => {
      this.emitNotificationToUser(userId, notification);
    });
  }
}
