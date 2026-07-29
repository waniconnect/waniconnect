import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BadgeCheck,
  Ban,
  BookmarkPlus,
  Briefcase,
  Check,
  Eye,
  Handshake,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import {
  canShowProfilePhotos,
  formatCompactPresenceLabel,
  INTEREST_ARM_MS,
} from '../profile/profileViewModel';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';

const actionCircle =
  'h-[44px] w-[44px] sm:h-[48px] sm:w-[48px] rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_4px_16px_rgba(0,0,0,0.10)] inline-flex items-center justify-center disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] active:scale-[0.96] transition-transform';

const metaRow =
  'mt-1 text-[13px] sm:text-[14px] text-[#7A5C20] dark:text-[#8b8fa8] leading-snug flex items-center gap-1.5 min-w-0';

/**
 * Rounded pill with Instagram-style progress stroke around the perimeter while arming.
 * Tap again while arming cancels (parent handles via onClick).
 */
function InterestArmPill({
  onClick,
  disabled = false,
  arming = false,
  armKey = 0,
  armDurationMs = INTEREST_ARM_MS,
  className = '',
  style,
  ariaLabel,
  grow = true,
  children,
}) {
  const wrapRef = useRef(null);
  const gradId = useId().replace(/:/g, '');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stroke = 3;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const apply = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rx = Math.max(0, box.h / 2 - stroke / 2);
  const rw = Math.max(0, box.w - stroke);
  const rh = Math.max(0, box.h - stroke);

  return (
    <div
      ref={wrapRef}
      className={`relative min-w-0 ${grow ? 'flex-1' : 'flex-none'}`}
      style={{ minHeight: box.h || undefined }}
    >      {arming && box.w > 0 && box.h > 0 ? (
        <svg
          className="absolute inset-0 pointer-events-none overflow-visible"
          width={box.w}
          height={box.h}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`pill-arm-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FACC15" />
              <stop offset="30%" stopColor="#F97316" />
              <stop offset="60%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <rect
            x={stroke / 2}
            y={stroke / 2}
            width={rw}
            height={rh}
            rx={rx}
            ry={rx}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-[#E8DDD4] dark:text-[#2d3148]"
            opacity={0.9}
          />
          <motion.rect
            key={`pill-arm-${armKey}`}
            x={stroke / 2}
            y={stroke / 2}
            width={rw}
            height={rh}
            rx={rx}
            ry={rx}
            fill="none"
            stroke={`url(#pill-arm-grad-${gradId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            initial={{ strokeDashoffset: 100 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: Math.max(armDurationMs, 1) / 1000, ease: 'linear' }}
          />
        </svg>
      ) : null}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-busy={arming || undefined}
        style={style}
        className={`relative z-[1] ${grow ? 'w-full' : 'w-auto'} h-[44px] sm:h-[48px] rounded-full text-[13px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${className}`}
      >
        {children}
      </button>
    </div>
  );
}

/**
 * Discover glance: photo on top, name + age + verification, work/location, action pills.
 * variant="home" embeds the same details in a compact Home “Today’s pick” card.
 */
export function DiscoverGlanceCard({
  match,
  index = 0,
  total = 0,
  online = null,
  interestPending = false,
  shortlistPending = false,
  skipPending = false,
  interestArm = null,
  variant = 'feed',
  onOpen,
  onArmInterest,
  onArmAcceptInterest,
  onArmDenyInterest,
  onClearInterestArm,
  onToggleShortlist,
  onHide,
}) {
  const isHome = variant === 'home';
  const canShowPhoto = canShowProfilePhotos({
    photoVisibility: match.photoVisibility,
    liked: match.liked,
    shortlisted: match.shortlisted,
    interestSent: match.interestSent,
  });

  const armed = interestArm?.id === match.id;
  const armAction = armed ? interestArm.action : null;
  const occupation = String(match.occupation || '').trim();
  const companyName = String(match.companyName || '').trim();
  const workLine = [occupation, companyName].filter(Boolean).join(' · ');
  const location = String(match.location || '').trim();
  const firstName = String(match.name || '').split(' ')[0] || 'them';
  const displayName = String(match.name || '').trim() || 'Unnamed Profile';
  const showPresence = Boolean(match.showLastSeen) || online === true;
  const presenceText = formatCompactPresenceLabel({
    online: online === true,
    lastSeenAt: match.showLastSeen ? match.lastSeenAt : null,
  });
  const hasCompat = typeof match.compatibility === 'number';
  const photoCount = Number(match.photoCount) > 0
    ? Number(match.photoCount)
    : (match.photo ? 1 : 0);
  const pendingIncoming =
    Boolean(match.interestReceived) && !Boolean(match.interestSent);
  const interestAccepted = Boolean(match.interestSent) && Boolean(match.interestReceived);

  const interestArming = armed && (armAction === 'send' || armAction === 'revoke' || armAction === 'accept');
  const denyArming = armed && armAction === 'deny';

  const armHint = !armed
    ? null
    : armAction === 'deny'
      ? 'Denying interest… tap Deny again to cancel'
      : armAction === 'accept'
        ? 'Accepting interest… tap again to cancel'
        : armAction === 'revoke'
          ? 'Removing interest… tap again to cancel'
          : 'Sending interest request… tap again to cancel';

  const handleInterestClick = () => {
    if (interestPending) return;
    if (armed) {
      onClearInterestArm?.();
      return;
    }
    if (pendingIncoming) {
      onArmAcceptInterest?.();
      return;
    }
    onArmInterest?.();
  };

  const handleDenyClick = () => {
    if (interestPending) return;
    if (denyArming) {
      onClearInterestArm?.();
      return;
    }
    if (armed) onClearInterestArm?.();
    onArmDenyInterest?.();
  };

  return (
    <article
      data-discover-glance="card"
      className={
        isHome
          ? 'relative w-full flex flex-col overflow-hidden'
          : 'relative w-full h-full shrink-0 snap-start snap-always flex flex-col overflow-hidden bg-[#F7F3EE] dark:bg-[#141726] px-4 pt-2 pb-1.5'
      }
    >
      <button
        type="button"
        onClick={onOpen}
        className={
          isHome
            ? 'relative w-full aspect-[4/5] max-h-[340px] overflow-hidden rounded-[20px] bg-[#E8DDD4] dark:bg-[#1c1f2e] shadow-[0_8px_24px_rgba(74,13,28,0.10)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] text-left'
            : 'relative w-full flex-1 min-h-[160px] overflow-hidden rounded-[22px] bg-[#E8DDD4] dark:bg-[#1c1f2e] shadow-[0_10px_32px_rgba(74,13,28,0.10)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.35)] text-left'
        }
        aria-label={`Open ${displayName}'s profile`}
      >
        {canShowPhoto ? (
          match.photo ? (
            <ImageWithFallback
              src={match.photo}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" />
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 bg-[#F3E7D3] dark:bg-[#2a2418]">
            <Handshake className="w-7 h-7 text-[#9A6B2F] dark:text-[#E8D5A3] mb-2" />
            <p className="text-sm font-semibold text-[#6B5344] dark:text-[#E8D5A3] text-center">
              Photos unlock on mutual interest
            </p>
            <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8] text-center mt-1">
              Send interest to see more of {firstName}.
            </p>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/40"
          aria-hidden="true"
        />

        {hasCompat ? (
          <span
            className="absolute top-3 left-3 z-10 inline-flex items-center rounded-full bg-black/45 backdrop-blur-sm px-2.5 py-1 text-[1.05rem] font-bold tabular-nums tracking-tight leading-none text-[#E8D5A3] shadow-[0_2px_10px_rgba(0,0,0,0.25)]"
            aria-label={`${Math.round(match.compatibility)} percent match`}
          >
            {Math.round(match.compatibility)}%
          </span>
        ) : null}

        {showPresence ? (
          <span
            className={`absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 h-7 max-w-[70%] rounded-full px-2.5 text-xs font-medium whitespace-nowrap backdrop-blur-sm ${
              online === true
                ? 'bg-[#166534]/85 text-[#ECFDF3] border border-white/15'
                : 'bg-black/45 text-white/95 border border-white/10'
            }`}
            aria-label={online === true ? 'Active now' : `Last active ${presenceText}`}
          >
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${online === true ? 'bg-[#86EFAC]' : 'bg-[#D1D5DB]'}`}
              aria-hidden="true"
            />
            <span className="truncate">{presenceText}</span>
          </span>
        ) : null}

        {canShowPhoto && photoCount > 1 ? (
          <span
            className="absolute bottom-3 right-3 z-10 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white pointer-events-none"
            aria-label={`Photo 1 of ${photoCount}`}
          >
            1/{photoCount}
          </span>
        ) : null}
      </button>

      <div className={`shrink-0 ${isHome ? 'mt-3 px-0.5' : 'mt-2.5'}`}>
        <button type="button" onClick={onOpen} className="w-full text-left">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className={`${isHome ? 'text-[1.25rem] sm:text-[1.4rem]' : 'text-[1.4rem] sm:text-[1.65rem]'} font-semibold text-[#4A0D1C] dark:text-[#e8e9f3] leading-[1.15] tracking-tight truncate min-w-0`}>
              {displayName}
              {match.age != null ? (
                <>
                  {', '}
                  <span className="tabular-nums">{match.age}</span>
                </>
              ) : null}
            </h2>
            <span
              className="flex-shrink-0 self-center"
              aria-label={match.verified ? 'Verified' : 'Not verified'}
            >
              {match.verified ? (
                <BadgeCheck
                  className="w-[2.15rem] h-[2.15rem] text-white fill-[#22C55E]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="w-[2.15rem] h-[2.15rem] text-white fill-[#EF4444]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
            </span>
          </div>
        </button>

        {workLine ? (
          <p className={metaRow}>
            <Briefcase className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
            <span className="truncate text-[#4A0D1C] dark:text-[#e8e9f3] font-medium">{workLine}</span>
          </p>
        ) : null}

        {location ? (
          <p className={metaRow}>
            <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </p>
        ) : null}
      </div>

      {armHint ? (
        <p className="shrink-0 mt-2 text-[12px] font-medium text-[#6B1428] dark:text-[#E8D5A3] leading-snug" role="status" aria-live="polite">
          {armHint}
        </p>
      ) : null}

      <div className={`shrink-0 ${isHome ? 'mt-3' : 'mt-2'} flex items-center justify-between gap-3`}>
        {match.skipped ? (
          <button
            type="button"
            disabled={skipPending}
            onClick={onHide}
            className="flex-1 min-h-[44px] sm:min-h-[48px] rounded-full text-sm font-semibold border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] text-[#4A0D1C] dark:text-[#e8e9f3] inline-flex items-center justify-center gap-2"
          >
            <Eye className="w-5 h-5" />
            Unhide profile
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={skipPending || armed}
              onClick={onHide}
              aria-label="Hide profile"
              className={`${actionCircle} text-[#6B7280] dark:text-[#9CA3AF] flex-shrink-0`}
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                disabled={shortlistPending || armed}
                onClick={onToggleShortlist}
                aria-label={match.shortlisted ? 'Remove shortlist' : 'Shortlist'}
                className={`${actionCircle} flex-shrink-0 ${
                  match.shortlisted
                    ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B15]'
                    : 'text-[#F59E0B]'
                }`}
              >
                <BookmarkPlus className="w-5 h-5" strokeWidth={2} />
              </button>

              {pendingIncoming ? (
                <>
                  <InterestArmPill
                    onClick={handleDenyClick}
                    disabled={interestPending}
                    arming={denyArming}
                    armKey={interestArm?.armKey || 0}
                    armDurationMs={INTEREST_ARM_MS}
                    grow={false}
                    ariaLabel={denyArming ? 'Denying interest… tap to cancel' : 'Deny interest'}
                    className="min-w-[5.25rem] px-3.5 bg-white dark:bg-[#1c1f2e] border border-[#FECACA] dark:border-[#7f1d1d]/60 text-[#B91C1C]"
                  >
                    <Ban className="w-[18px] h-[18px]" strokeWidth={2} />
                    Deny
                  </InterestArmPill>
                  <InterestArmPill
                    onClick={handleInterestClick}
                    disabled={interestPending}
                    arming={interestArming && armAction === 'accept'}
                    armKey={interestArm?.armKey || 0}
                    armDurationMs={INTEREST_ARM_MS}
                    grow={false}
                    ariaLabel={
                      armAction === 'accept'
                        ? 'Accepting interest… tap to cancel'
                        : 'Accept interest'
                    }
                    className="min-w-[8.5rem] px-3.5 bg-[#22C55E] text-white shadow-[0_8px_22px_rgba(34,197,94,0.28)]"
                  >
                    <Check className="w-[18px] h-[18px]" strokeWidth={2.5} />
                    {interestPending ? 'Accepting…' : 'Accept'}
                  </InterestArmPill>
                </>
              ) : (
                <InterestArmPill
                  onClick={handleInterestClick}
                  disabled={interestPending}
                  arming={interestArming && (armAction === 'send' || armAction === 'revoke')}
                  armKey={interestArm?.armKey || 0}
                  armDurationMs={INTEREST_ARM_MS}
                  grow={false}
                  ariaLabel={
                    interestArming
                      ? (armAction === 'revoke'
                        ? 'Removing interest… tap to cancel'
                        : 'Sending interest… tap to cancel')
                      : interestAccepted
                        ? 'Interest accepted'
                        : match.interestSent
                          ? 'Interest sent'
                          : 'Send interest'
                  }
                  className={
                    match.interestSent
                      ? 'min-w-[8.75rem] px-3.5 border border-[#22C55E]/35 bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
                      : 'min-w-[8.75rem] px-3.5 text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)]'
                  }
                  style={match.interestSent ? undefined : { background: PRIMARY_BTN }}
                >
                  <Handshake className="w-[18px] h-[18px]" strokeWidth={2} />
                  {interestPending
                    ? (armAction === 'revoke' ? 'Removing…' : 'Sending…')
                    : interestAccepted
                      ? 'Matched'
                      : match.interestSent
                        ? 'Interest sent'
                        : 'Send interest'}
                </InterestArmPill>
              )}
            </div>
          </>
        )}
      </div>

      {isHome ? null : total > 1 && index < total - 1 ? (
        <p className="shrink-0 mt-1.5 mb-0.5 text-center text-[11px] font-medium text-[#9CA3AF] dark:text-[#6b7280]">
          Scroll for next person
        </p>
      ) : !isHome && total > 1 ? (
        <p className="shrink-0 mt-1.5 mb-0.5 text-center text-[11px] font-medium text-[#9CA3AF] dark:text-[#6b7280]">
          You’ve seen everyone · scroll up anytime
        </p>
      ) : !isHome ? (
        <div className="shrink-0 h-1.5" />
      ) : null}
    </article>
  );
}

export { INTEREST_ARM_MS as DISCOVER_INTEREST_ARM_MS };
