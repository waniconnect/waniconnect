import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { assertMobileCandidateTransport } from '../security/mobile-device.transport';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { extractSocketAccessToken } from '../auth/socket-auth';
import { AuthSessionService } from '../auth/auth-session.service';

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

/** Explicit allowlist in production; open only in development (match ChatGateway). */
const gatewayCorsOrigin = isDev
  ? true
  : Array.from(new Set([...socketAllowedOrigins]));

/**
 * Real-time notification delivery gateway.
 * All authenticated roles (CANDIDATE, CREATOR, STAFF) may connect here.
 * Chat functionality is intentionally excluded — see ChatGateway.
 */
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: gatewayCorsOrigin,
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly authSessions: AuthSessionService,
  ) {}

  async handleConnection(client: Socket) {
    try {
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

      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }
}
