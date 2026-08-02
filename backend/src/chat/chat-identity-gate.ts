import { ProfileVerificationStatus } from '../prisma/client';

export const CHAT_IDENTITY_SEND_BLOCKED_CODE = 'CHAT_IDENTITY_VERIFICATION_REQUIRED';

/** Calendar days since account creation (UTC day boundaries). */
export function getAccountAgeDays(createdAt: Date | string | null | undefined, now = new Date()): number {
  if (!createdAt) return 0;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 0;
  const start = Date.UTC(created.getUTCFullYear(), created.getUTCMonth(), created.getUTCDate());
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((end - start) / 86_400_000));
}

/**
 * Soft reminder phases for candidate identity (masked Aadhaar) in chat.
 * Day 0–2: none · Day 3–4: soft · Day 5–6: stronger · Day 7+: hard send block
 */
export type ChatIdentityPhase = 'none' | 'soft' | 'strong' | 'blocked';

export function getChatIdentityPhase(accountAgeDays: number): ChatIdentityPhase {
  if (accountAgeDays >= 7) return 'blocked';
  if (accountAgeDays >= 5) return 'strong';
  if (accountAgeDays >= 3) return 'soft';
  return 'none';
}

/** Upload unlocks chatting instantly (same rule as browse gate). */
export function isChatIdentityUnlocked(
  verificationStatus: ProfileVerificationStatus | string | null | undefined,
): boolean {
  const status = String(verificationStatus || '').toUpperCase();
  return status === 'PENDING_REVIEW' || status === 'APPROVED';
}

export function buildChatIdentityReminder(phase: ChatIdentityPhase): {
  level: ChatIdentityPhase;
  title: string;
  body: string;
  cta: string;
} | null {
  if (phase === 'soft') {
    return {
      level: 'soft',
      title: 'Become a Trusted Member',
      body: 'Complete your identity verification to continue enjoying uninterrupted conversations. We only accept masked Aadhaar — it stays encrypted, is never shown to others, and is used only to confirm you are genuine.',
      cta: 'Verify identity',
    };
  }
  if (phase === 'strong') {
    return {
      level: 'strong',
      title: 'Verify your identity soon',
      body: 'Other members know Trusted Members are genuine. Verify within a few days so you can keep chatting without interruption. Masked Aadhaar only — securely encrypted, never displayed.',
      cta: 'Become a Trusted Member',
    };
  }
  if (phase === 'blocked') {
    return {
      level: 'blocked',
      title: 'Identity verification is required to continue chatting',
      body: 'You can still browse profiles and receive interests. Verify your identity to send messages again. We only accept masked Aadhaar — encrypted, never shown publicly, used only for trust.',
      cta: 'Verify identity',
    };
  }
  return null;
}
