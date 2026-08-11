import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlayEarlyAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Idempotent public submit: unique on email.
   * Always returns success shape so we do not leak whether an email was already registered.
   */
  async requestAccess(emailRaw: string, opts?: { source?: string; userAgent?: string }) {
    const email = String(emailRaw || '')
      .trim()
      .toLowerCase();
    if (!email) {
      return { success: true };
    }

    const source = opts?.source?.trim()?.slice(0, 64) || 'welcome_hero';
    const userAgent = opts?.userAgent?.trim()?.slice(0, 512) || null;

    try {
      await this.prisma.playEarlyAccessRequest.upsert({
        where: { email },
        create: {
          email,
          source,
          userAgent,
          status: 'PENDING',
        },
        update: {
          // Keep original status if already invited/declined; refresh UA/source lightly.
          userAgent: userAgent ?? undefined,
          source: source || undefined,
        },
      });
    } catch {
      // Race on unique email — still success.
    }

    return { success: true };
  }
}
