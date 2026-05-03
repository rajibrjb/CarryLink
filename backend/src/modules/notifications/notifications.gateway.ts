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
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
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

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      // Extract token from handshake auth
      const token = client.handshake.auth.token;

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
