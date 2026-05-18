import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

const socketAllowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/**
 * Real-time notification delivery gateway.
 * All authenticated roles (CANDIDATE, CREATOR, STAFF) may connect here.
 * Chat functionality is intentionally excluded — see ChatGateway.
 */
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: socketAllowedOrigins.length > 0 ? socketAllowedOrigins : true,
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });

      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }
}
