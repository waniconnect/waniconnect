import { ProfileVerificationStatus } from '../prisma/client';
import { isSelfieVerificationEnabled } from '../verification/aadhaar-feature';

export const CHAT_IDENTITY_SEND_BLOCKED_CODE = 'CHAT_IDENTITY_VERIFICATION_REQUIRED';

/**
 * Chat Trusted-Member / selfie send-block.
 * Requires selfie verification master flag (ON by default).
 * Set CHAT_IDENTITY_GATE_ENABLED=false to keep selfie uploads but skip chat hard-block.
 */
export function isChatIdentityGateEnabled(): boolean {
  if (!isSelfieVerificationEnabled()) return false;
  const raw = String(process.env.CHAT_IDENTITY_GATE_ENABLED ?? 'true').trim().toLowerCase();
  return raw !== 'false' && raw !== '0' && raw !== 'off';
}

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
 * Soft reminder phases for candidate selfie identity in chat.
 * Day 0–2: none · Day 3–4: soft · Day 5–6: stronger · Day 7+: hard send block
 * (Only applied when isChatIdentityGateEnabled() is true.)
 */
export type ChatIdentityPhase = 'none' | 'soft' | 'strong' | 'blocked';

export function getChatIdentityPhase(accountAgeDays: number): ChatIdentityPhase {
  if (!isChatIdentityGateEnabled()) return 'none';
  if (accountAgeDays >= 7) return 'blocked';
  if (accountAgeDays >= 5) return 'strong';
  if (accountAgeDays >= 3) return 'soft';
  return 'none';
}

/** Upload unlocks chatting instantly (same rule as browse gate). */
export function isChatIdentityUnlocked(
  verificationStatus: ProfileVerificationStatus | string | null | undefined,
): boolean {
  // Feature off → treat everyone as unlocked (no Trusted Member hard-block).
  if (!isChatIdentityGateEnabled()) return true;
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
      body: 'Complete selfie verification to keep chatting without interruption. Upload a clear face photo — it stays encrypted, is never shown to others, and is only used to confirm you are genuine.',
      cta: 'Verify with selfie',
    };
  }
  if (phase === 'strong') {
    return {
      level: 'strong',
      title: 'Verify your identity soon',
      body: 'Other members know Trusted Members are genuine. Verify with a selfie within a few days so you can keep chatting without interruption. Encrypted, never displayed publicly.',
      cta: 'Become a Trusted Member',
    };
  }
  if (phase === 'blocked') {
    return {
      level: 'blocked',
      title: 'Identity verification is required to continue chatting',
      body: 'You can still browse profiles and receive interests. Upload a selfie to send messages again. Encrypted, never shown publicly, used only for trust.',
      cta: 'Verify with selfie',
    };
  }
  return null;
}
