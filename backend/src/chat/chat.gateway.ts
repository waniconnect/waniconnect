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
import { JwtService } from '@nestjs/jwt';
import { Role } from '../auth/roles.enum';
import { ChatService } from './chat.service';

const socketAllowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/**
 * Chat is restricted to CANDIDATE role only.
 * CREATOR and STAFF have no access to the chat section.
 */
@WebSocketGateway({
  cors: {
    origin: socketAllowedOrigins.length > 0 ? socketAllowedOrigins : true,
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });

      // Only CANDIDATE may use chat
      if (payload.role !== Role.CANDIDATE) {
        client.disconnect();
        return;
      }

      const wasOnline = this.chatService.isUserOnline(payload.sub);
      client.data.userId = payload.sub;
      client.data.role = payload.role;
      this.chatService.registerSocket(payload.sub, client.id);
      client.join(`user:${payload.sub}`);

      const peerPresence = await this.chatService.getPeerPresenceSnapshot(payload.sub);
      for (const presence of peerPresence) {
        client.emit('chat:presence', presence);
      }

      if (!wasOnline) {
        await this.chatService.broadcastPresence(this.server, payload.sub, true);
      }
    } catch {
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    if (!userId) {
      return;
    }

    const wasOnline = this.chatService.isUserOnline(userId);
    this.chatService.handleDisconnect(userId, client.id);

    if (wasOnline && !this.chatService.isUserOnline(userId)) {
      await this.chatService.recordDisconnectActivity(userId);
      await this.chatService.broadcastPresence(this.server, userId, false);
    }
  }

  @SubscribeMessage('chat:activate')
  async handleActivateConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId?: string | null },
  ) {
    this.chatService.setActiveConversation(client.data.userId, data?.conversationId || null);
    return { ok: true };
  }
}
