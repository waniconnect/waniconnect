import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '../prisma/client';
import * as webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service';
import { FcmPushService } from './fcm-push.service';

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
  /** Sender/actor profile photo URL (optional; prefer iconProfileId for large photos). */
  icon?: string | null;
  /** When set, push icon uses a resized public avatar endpoint (avoids multi‑MB CloudFront fails). */
  iconProfileId?: string | null;
  /** Chat pushes: group + stack by conversation in the service worker. */
  conversationId?: string | null;
  /** Chat pushes: profile to address when replying from the notification. */
  senderProfileId?: string | null;
  /** Server-stacked unread previews (LinkedIn-style multi-line body). */
  messages?: Array<{ id?: string; text: string; timestamp: number }> | null;
};

const DEFAULT_PUBLIC_ORIGIN = 'https://waniconnect.com';
/** Full-color brand mark — large-icon fallback + site identity. */
const BRAND_ICON_PATH = '/app_logo.png';
/** Android badge must be white-on-transparent (opaque color assets become blank squares). */
const BRAND_BADGE_PATH = '/icons/notification-badge-96.png';
/** Web Push providers (notably Apple) reject payloads above ~4KB. */
const WEB_PUSH_MAX_BYTES = 3800;
const WEB_PUSH_RETRY_DELAY_MS = 2000;

type PushPayloadObject = {
  title: string;
  body: string;
  type: NotificationType | string;
  url: string;
  icon: string;
  brandIcon: string;
  badge: string;
  playSound: boolean;
  timestamp: number;
  conversationId: string | null;
  senderProfileId: string | null;
  messages?: Array<{ id?: string; text: string; timestamp: number }> | null;
};

function truncateText(value: string, max: number): string {
  const normalized = String(value || '').trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, Math.max(0, max - 1))}…`;
}

function payloadByteLength(payloadObject: PushPayloadObject): number {
  return Buffer.byteLength(JSON.stringify(payloadObject), 'utf8');
}

/** Keep Web Push JSON under provider limits; SW can stack from `body` when `messages` is omitted. */
export function compactPushPayloadObject(input: PushPayloadObject): PushPayloadObject {
  const next: PushPayloadObject = {
    ...input,
    title: truncateText(input.title, 120),
    body: truncateText(input.body, 900),
  };

  if (Array.isArray(input.messages) && input.messages.length > 0) {
    next.messages = input.messages
      .slice(-3)
      .map((row) => ({
        ...row,
        text: truncateText(row.text, 200),
      }));
  } else {
    next.messages = null;
  }

  if (payloadByteLength(next) <= WEB_PUSH_MAX_BYTES) {
    return next;
  }

  const bodyLines = String(next.body || '')
    .split('\n')
    .map((line) => truncateText(line, 180))
    .filter(Boolean)
    .slice(-3);
  next.messages = null;
  next.body = bodyLines.join('\n') || truncateText(input.body, 180);

  if (payloadByteLength(next) <= WEB_PUSH_MAX_BYTES) {
    return next;
  }

  return {
    title: truncateText(next.title, 80),
    body: bodyLines[bodyLines.length - 1] || truncateText(input.body, 180) || 'New notification',
    type: next.type,
    url: next.url || '/notifications',
    icon: next.brandIcon || next.icon,
    brandIcon: next.brandIcon,
    badge: next.badge,
    playSound: next.playSound,
    timestamp: next.timestamp,
    conversationId: next.conversationId,
    senderProfileId: next.senderProfileId,
    messages: null,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatPushError(error: unknown): string {
  const err = error as {
    message?: string;
    statusCode?: number;
    body?: string;
    code?: string;
    errors?: Array<{ code?: string; message?: string }>;
  };
  if (err?.code === 'ETIMEDOUT' || err?.code === 'ENETUNREACH') {
    return `${err.code} reaching push provider`;
  }
  if (Array.isArray(err?.errors) && err.errors.length > 0) {
    const nested = err.errors.find((entry) => entry?.code || entry?.message);
    if (nested?.code === 'ETIMEDOUT' || nested?.code === 'ENETUNREACH') {
      return `${nested.code} reaching push provider`;
    }
    if (nested?.message) {
      return nested.message;
    }
  }
  const statusCode = Number(err?.statusCode || 0);
  const message = String(err?.message || '').trim();
  const body = String(err?.body || '').trim();
  const parts = [
    statusCode ? `HTTP ${statusCode}` : '',
    message,
    body,
  ].filter(Boolean);
  return parts.join(' — ') || 'unknown error';
}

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

function resolvePublicOrigin(): string {
  const raw = (
    process.env.CLIENT_URL
    || process.env.PUBLIC_APP_URL
    || DEFAULT_PUBLIC_ORIGIN
  ).trim();
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return url.origin;
  } catch {
    return DEFAULT_PUBLIC_ORIGIN;
  }
}

/** Absolute HTTPS URL required by Android Chrome for notification icons. */
export function toAbsolutePublicUrl(value?: string | null): string | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  const origin = resolvePublicOrigin();
  if (raw.startsWith('/')) return `${origin}${raw}`;
  return `${origin}/${raw}`;
}

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);
  private readonly vapidPublicKey: string;
  private readonly vapidPrivateKey: string;
  private readonly vapidSubject: string;
  private readonly brandIconUrl: string;
  private readonly brandBadgeUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly fcmPushService: FcmPushService,
  ) {
    const vapid = resolveVapidEnv();
    this.vapidPublicKey = vapid.publicKey;
    this.vapidPrivateKey = vapid.privateKey;
    this.vapidSubject = vapid.subject;
    this.brandIconUrl = toAbsolutePublicUrl(BRAND_ICON_PATH) || `${DEFAULT_PUBLIC_ORIGIN}${BRAND_ICON_PATH}`;
    this.brandBadgeUrl = toAbsolutePublicUrl(BRAND_BADGE_PATH) || `${DEFAULT_PUBLIC_ORIGIN}${BRAND_BADGE_PATH}`;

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

    if (input.preferenceKey && settings && settings[input.preferenceKey] === false) {
      return;
    }

    const origin = resolvePublicOrigin();
    const resizedAvatar = input.iconProfileId
      ? `${origin}/api/notifications/push-avatar/${encodeURIComponent(input.iconProfileId)}`
      : null;
    const profileIcon = resizedAvatar || toAbsolutePublicUrl(input.icon);
    const payloadObject = compactPushPayloadObject({
      title: input.title,
      body: input.body,
      type: input.type,
      url: input.url || '/notifications',
      icon: profileIcon || this.brandIconUrl,
      brandIcon: this.brandIconUrl,
      badge: this.brandBadgeUrl,
      playSound: settings?.notifSounds !== false,
      timestamp: Date.now(),
      conversationId: input.conversationId || null,
      senderProfileId: input.senderProfileId || null,
      messages: Array.isArray(input.messages) ? input.messages : null,
    });
    const payload = JSON.stringify(payloadObject);

    const webConfigured = this.isConfigured();
    const fcmConfigured = this.fcmPushService.isConfigured();
    if (subscriptions.length === 0 && !fcmConfigured) {
      this.logger.warn(
        `No push subscriptions stored for user ${input.userId}; skipping OS push (${input.type}). Re-enable push in Settings.`,
      );
    }

    if (webConfigured && subscriptions.length > 0) {
      await Promise.all(
        subscriptions.map((subscription) => this.deliverWebPush(subscription, payload)),
      );
    }

    if (fcmConfigured) {
      await this.fcmPushService.sendToUser(input.userId, {
        title: payloadObject.title,
        body: payloadObject.body,
        type: String(payloadObject.type),
        url: payloadObject.url,
        icon: payloadObject.icon,
        badge: payloadObject.badge,
        conversationId: payloadObject.conversationId,
        senderProfileId: payloadObject.senderProfileId,
      });
    }
  }

  private async deliverWebPush(
    subscription: {
      endpoint: string;
      p256dh: string;
      auth: string;
    },
    payload: string,
  ) {
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.p256dh,
        auth: subscription.auth,
      },
    };

    try {
      await webpush.sendNotification(pushSubscription, payload);
      return;
    } catch (error: unknown) {
      const statusCode = Number((error as { statusCode?: number })?.statusCode || 0);
      if (statusCode === 404 || statusCode === 410) {
        await this.prisma.pushSubscription.deleteMany({
          where: { endpoint: subscription.endpoint },
        });
        return;
      }

      const shouldRetry = statusCode === 413 || !statusCode || statusCode >= 500;
      if (!shouldRetry) {
        this.logger.warn(
          `Failed to send push notification to ${subscription.endpoint}: ${formatPushError(error)}`,
        );
        return;
      }

      if (statusCode === 413) {
        try {
          const parsed = JSON.parse(payload) as PushPayloadObject;
          const compact = JSON.stringify(compactPushPayloadObject({
            ...parsed,
            messages: null,
            body: truncateText(parsed.body, 240),
          }));
          await webpush.sendNotification(pushSubscription, compact);
          this.logger.warn(
            `Push payload trimmed for ${subscription.endpoint} after HTTP 413.`,
          );
          return;
        } catch (retryError: unknown) {
          this.logger.warn(
            `Failed to send trimmed push notification to ${subscription.endpoint}: ${formatPushError(retryError)}`,
          );
          return;
        }
      }

      await sleep(WEB_PUSH_RETRY_DELAY_MS);
      try {
        await webpush.sendNotification(pushSubscription, payload);
        this.logger.warn(
          `Push delivery recovered for ${subscription.endpoint} after retry.`,
        );
      } catch (retryError: unknown) {
        this.logger.warn(
          `Failed to send push notification to ${subscription.endpoint}: ${formatPushError(retryError)}`,
        );
      }
    }
  }
}
