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
import { PrismaService } from '../prisma/prisma.service';
import { assertMobileCandidateTransport } from '../security/mobile-device.transport';
import { AuthSessionService } from '../auth/auth-session.service';
import { extractSocketAccessToken } from '../auth/socket-auth';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/$/, '');
}

function isHostLocalOrIp(hostname: string): boolean {
  return hostname === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}

function expandOriginVariants(origin: string): string[] {
  const normalized = normalizeOrigin(origin);
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname;
    if (isHostLocalOrIp(host)) {
      return [normalized];
    }

    const variants = new Set<string>([normalized]);
    const altHost = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
    if (altHost && altHost !== host) {
      variants.add(`${parsed.protocol}//${altHost}${parsed.port ? `:${parsed.port}` : ''}`);
    }

    return Array.from(variants);
  } catch {
    return [normalized];
  }
}

const socketAllowedOrigins = Array.from(
  new Set(
    [process.env.ALLOWED_ORIGINS, process.env.CLIENT_URL]
      .flatMap((value) => (value || '').split(','))
      .map((origin) => origin.trim())
      .filter(Boolean)
      .flatMap((origin) => expandOriginVariants(origin)),
  ),
);

const isDev = process.env.NODE_ENV !== 'production';

/** Explicit allowlist in production; open only in development. */
const gatewayCorsOrigin = isDev
  ? true
  : Array.from(new Set([...socketAllowedOrigins]));

/**
 * Chat is available to CANDIDATE and CREATOR.
 * Creator↔creator only (never mixed with candidates) is enforced in ChatService.
 */
@WebSocketGateway({
  cors: {
    origin: gatewayCorsOrigin,
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  private readonly connectionAttempts = new Map<string, number[]>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
    private readonly prisma: PrismaService,
    private readonly authSessions: AuthSessionService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const address = client.handshake.address || 'unknown';
      const cutoff = Date.now() - 60_000;
      const recentAttempts = (this.connectionAttempts.get(address) || [])
        .filter((timestamp) => timestamp >= cutoff);
      if (recentAttempts.length >= 20) {
        client.disconnect();
        return;
      }
      recentAttempts.push(Date.now());
      this.connectionAttempts.set(address, recentAttempts);

      const token = extractSocketAccessToken(client);
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });
      if (payload?.typ === 'refresh') {
        client.disconnect();
        return;
      }
      if (payload?.sid) {
        try {
          await this.authSessions.assertSessionActive(String(payload.sid), String(payload.sub));
        } catch {
          client.disconnect();
          return;
        }
      }

      const deviceBlock = assertMobileCandidateTransport({
        userAgent: client.handshake.headers['user-agent'],
        client: client.handshake.auth?.client,
        deviceProof: client.handshake.auth?.deviceProof,
        role: payload.role,
      });
      if (deviceBlock) {
        client.disconnect();
        return;
      }

      // Candidates and creators may use chat (Cr↔Cr / C↔C enforced in service).
      if (payload.role !== Role.CANDIDATE && payload.role !== Role.CREATOR) {
        client.disconnect();
        return;
      }
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          isActive: true,
          isBanned: true,
          tokenVersion: true,
        },
      });
      const tokenVersion = Number(payload.tv ?? 0);
      if (
        !user
        || !user.isActive
        || user.isBanned
        || tokenVersion !== user.tokenVersion
      ) {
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

      await this.chatService.markPendingDelivered(this.server, payload.sub);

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
    const userId = client.data.userId as string | undefined;
    if (!userId) {
      client.disconnect();
      return { ok: false };
    }

    try {
      await this.chatService.assertChatSessionActive(userId);
      await this.chatService.setActiveConversation(userId, data?.conversationId || null);
      return { ok: true };
    } catch {
      await this.chatService.setActiveConversation(userId, null);
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { isActive: true, isBanned: true },
      });
      if (!user || !user.isActive || user.isBanned) {
        client.disconnect();
      }
      return { ok: false };
    }
  }
}
