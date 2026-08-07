import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '../prisma/client';
import * as webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service';

type PushPreferenceKey =
  | 'notifMatches'
  | 'notifMessages'
  | 'notifProfileViews'
  | 'notifInterests'
  | 'notifVerification';

type PushMessageInput = {
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  url?: string;
  preferenceKey?: PushPreferenceKey;
};

function resolveVapidEnv() {
  const publicKey =
    process.env.PUSH_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || '';
  const privateKey =
    process.env.PUSH_VAPID_PRIVATE_KEY || process.env.VAPID_PRIVATE_KEY || '';
  const subject =
    process.env.PUSH_VAPID_SUBJECT
    || process.env.VAPID_SUBJECT
    || 'mailto:support@waniconnect.com';
  return { publicKey, privateKey, subject };
}

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);
  private readonly vapidPublicKey: string;
  private readonly vapidPrivateKey: string;
  private readonly vapidSubject: string;

  constructor(private readonly prisma: PrismaService) {
    const vapid = resolveVapidEnv();
    this.vapidPublicKey = vapid.publicKey;
    this.vapidPrivateKey = vapid.privateKey;
    this.vapidSubject = vapid.subject;

    if (this.isConfigured()) {
      webpush.setVapidDetails(this.vapidSubject, this.vapidPublicKey, this.vapidPrivateKey);
      this.logger.log('Web push enabled (VAPID configured).');
    } else {
      this.logger.warn(
        'Web push is disabled: set PUSH_VAPID_PUBLIC_KEY and PUSH_VAPID_PRIVATE_KEY (or VAPID_*) to enable browser push.',
      );
    }
  }

  getPublicKey() {
    return this.vapidPublicKey || null;
  }

  isConfigured() {
    return Boolean(this.vapidPublicKey && this.vapidPrivateKey);
  }

  async saveSubscription(input: {
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent?: string;
  }) {
    if (!this.isConfigured()) {
      return { enabled: false };
    }

    await this.prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      update: {
        userId: input.userId,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent,
      },
      create: {
        userId: input.userId,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent,
      },
    });

    return { enabled: true };
  }

  async removeSubscription(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });

    return { success: true };
  }

  async countSubscriptionsForUser(userId: string): Promise<number> {
    return this.prisma.pushSubscription.count({ where: { userId } });
  }

  async sendToUser(input: PushMessageInput) {
    if (!this.isConfigured()) {
      return;
    }

    const [subscriptions, settings] = await Promise.all([
      this.prisma.pushSubscription.findMany({ where: { userId: input.userId } }),
      this.prisma.userSettings.findUnique({
        where: { userId: input.userId },
        select: {
          notifMatches: true,
          notifMessages: true,
          notifProfileViews: true,
          notifInterests: true,
          notifVerification: true,
          notifSounds: true,
        },
      }),
    ]);

    if (subscriptions.length === 0) {
      this.logger.warn(
        `No push subscriptions stored for user ${input.userId}; skipping OS push (${input.type}). Re-enable "Browser push" in Settings.`,
      );
      return;
    }

    if (input.preferenceKey && settings && settings[input.preferenceKey] === false) {
      return;
    }

    const payload = JSON.stringify({
      title: input.title,
      body: input.body,
      type: input.type,
      url: input.url || '/notifications',
      playSound: settings?.notifSounds !== false,
      timestamp: Date.now(),
    });

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            payload,
          );
        } catch (error: any) {
          const statusCode = Number(error?.statusCode || 0);
          if (statusCode === 404 || statusCode === 410) {
            await this.prisma.pushSubscription.deleteMany({
              where: { endpoint: subscription.endpoint },
            });
            return;
          }

          this.logger.warn(
            `Failed to send push notification to ${subscription.endpoint}: ${error?.message || 'unknown error'}`,
          );
        }
      }),
    );
  }
}
