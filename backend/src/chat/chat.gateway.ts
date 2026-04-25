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

/**
 * Chat is restricted to CANDIDATE role only.
 * CREATOR and STAFF have no access to the chat section.
 * ADMIN can access for moderation (role check allows ADMIN through).
 */
@WebSocketGateway({ cors: { origin: process.env.CLIENT_URL } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });

      // Only CANDIDATE (and ADMIN for moderation) may use chat
      if (payload.role !== Role.CANDIDATE && payload.role !== Role.ADMIN) {
        client.disconnect();
        return;
      }

      client.data.userId = payload.sub;
      client.data.role = payload.role;
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.chatService.handleDisconnect(client.data.userId);
  }

  @SubscribeMessage('message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { toUserId: string; content: string },
  ) {
    return this.chatService.saveAndEmit(this.server, client.data.userId, data);
  }
}
