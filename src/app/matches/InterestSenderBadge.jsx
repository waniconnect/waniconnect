import { Users, UserRound } from 'lucide-react';
import {
  interestSentByLabel,
  normalizeInterestSenderKind,
} from './interestAttribution';

/**
 * Compact badge: "Interest sent by family" | "Interest sent by candidate".
 */
export function InterestSenderBadge({
  kind = null,
  className = '',
  compact = false,
}) {
  const normalized = normalizeInterestSenderKind(kind);
  const label = interestSentByLabel(normalized);
  if (!label) return null;

  const isFamily = normalized === 'family';
  const Icon = isFamily ? Users : UserRound;

  return (
    <span
      className={`inline-flex items-center gap-1 max-w-full rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-none ${
        isFamily
          ? 'border-[#E8D5A3]/50 bg-[#E8D5A3]/15 text-[#7A5C20] dark:border-[#E8D5A3]/35 dark:bg-[#E8D5A3]/10 dark:text-[#E8D5A3]'
          : 'border-[#6B1428]/25 bg-[#6B1428]/08 text-[#6B1428] dark:border-[#E8D5A3]/30 dark:bg-[#E8D5A3]/08 dark:text-[#E8D5A3]'
      } ${className}`}
      title={label}
    >
      <Icon className="w-3 h-3 shrink-0" strokeWidth={2.25} aria-hidden />
      <span className="truncate">{compact ? (isFamily ? 'From family' : 'From candidate') : label}</span>
    </span>
  );
}
