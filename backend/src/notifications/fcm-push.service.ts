import { Injectable, Logger } from '@nestjs/common';
import type { Messaging } from 'firebase-admin/messaging';
import { PrismaService } from '../prisma/prisma.service';

type FcmPayload = {
  title: string;
  body: string;
  type: string;
  url: string;
  icon?: string | null;
  badge?: string | null;
  conversationId?: string | null;
  senderProfileId?: string | null;
};

@Injectable()
export class FcmPushService {
  private readonly logger = new Logger(FcmPushService.name);
  private messaging: Messaging | null = null;
  private initialized = false;

  constructor(private readonly prisma: PrismaService) {
    this.tryInitialize();
  }

  private tryInitialize() {
    if (this.initialized) return;
    this.initialized = true;

    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    if (!raw) {
      this.logger.warn(
        'FCM is disabled: set FIREBASE_SERVICE_ACCOUNT_JSON to enable native Android push.',
      );
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const admin = require('firebase-admin') as typeof import('firebase-admin');
      const serviceAccount = JSON.parse(raw);
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
      }
      this.messaging = admin.messaging();
      this.logger.log('FCM enabled (firebase-admin initialized).');
    } catch (error: unknown) {
      this.messaging = null;
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`FCM initialization failed: ${message}`);
    }
  }

  isConfigured() {
    return this.messaging !== null;
  }

  async saveToken(input: {
    userId: string;
    token: string;
    platform?: string;
    userAgent?: string;
  }) {
    if (!input.token?.trim()) {
      return { enabled: false };
    }

    await this.prisma.nativePushToken.upsert({
      where: { token: input.token },
      update: {
        userId: input.userId,
        platform: input.platform || 'android',
        userAgent: input.userAgent,
      },
      create: {
        userId: input.userId,
        token: input.token,
        platform: input.platform || 'android',
        userAgent: input.userAgent,
      },
    });

    this.logger.log(
      `Native push token saved for user ${input.userId} (${input.platform || 'android'}).`,
    );

    return { enabled: true };
  }

  async removeToken(userId: string, token: string) {
    await this.prisma.nativePushToken.deleteMany({
      where: { userId, token },
    });
    return { success: true };
  }

  async countTokensForUser(userId: string): Promise<number> {
    return this.prisma.nativePushToken.count({ where: { userId } });
  }

  async sendToUser(userId: string, payload: FcmPayload) {
    if (!this.messaging) {
      return;
    }

    const tokens = await this.prisma.nativePushToken.findMany({
      where: { userId },
    });
    if (tokens.length === 0) {
      return;
    }

    await Promise.all(
      tokens.map(async (row) => {
        try {
          await this.messaging!.send({
            token: row.token,
            notification: {
              title: payload.title,
              body: payload.body,
            },
            data: {
              title: payload.title,
              body: payload.body,
              type: payload.type,
              url: payload.url,
              icon: payload.icon || '',
              badge: payload.badge || '',
              conversationId: payload.conversationId || '',
              senderProfileId: payload.senderProfileId || '',
            },
            android: {
              priority: 'high',
              notification: {
                channelId: 'wani_default',
                icon: 'ic_notification',
              },
            },
          });
        } catch (error: unknown) {
          const code = (error as { code?: string })?.code || '';
          const message = error instanceof Error ? error.message : String(error);
          if (
            code === 'messaging/registration-token-not-registered'
            || code === 'messaging/invalid-registration-token'
          ) {
            await this.prisma.nativePushToken.deleteMany({ where: { token: row.token } });
            return;
          }
          this.logger.warn(`Failed to send FCM to ${row.token.slice(0, 12)}…: ${message}`);
        }
      }),
    );
  }
}
