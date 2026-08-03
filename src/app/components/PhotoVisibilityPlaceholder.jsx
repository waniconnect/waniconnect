import { Users } from 'lucide-react';

/**
 * Placeholder when extra photos are limited (candidates-only setting) for creator viewers.
 * Primary photo is always shown separately when available.
 */
export function PhotoVisibilityPlaceholder({ photoVisibility = 'CANDIDATES', isMatch = false, className = '' }) {
  void isMatch;
  const mode = String(photoVisibility || '').trim().toUpperCase();
  if (mode === 'ALL') return null;
  // Legacy NONE / MATCHES and current CANDIDATES: extras limited for non-candidates.
  if (mode !== 'CANDIDATES' && mode !== 'MATCHES' && mode !== 'NONE') return null;

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center px-6 bg-gradient-to-b from-[#FDF8F3] to-[#F5EDE4] dark:from-muted dark:to-card ${className}`}
    >
      <div className="w-14 h-14 rounded-full bg-white/70 dark:bg-black/20 flex items-center justify-center mb-3 text-[#6B1428] dark:text-[#E8D5A3]">
        <Users className="w-7 h-7" />
      </div>
      <p className="text-base font-semibold text-[#6B1428] dark:text-[#E8D5A3] text-center mb-1.5">
        More photos for candidates
      </p>
      <p className="text-sm text-[#6B1428] dark:text-[#E8D5A3] text-center leading-relaxed opacity-90 max-w-[16rem]">
        Extra photos on this profile are visible to candidates only.
      </p>
    </div>
  );
}
