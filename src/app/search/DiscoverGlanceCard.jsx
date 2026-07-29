import { motion } from 'motion/react';
import {
  BadgeCheck,
  BookmarkPlus,
  Briefcase,
  ChevronRight,
  Handshake,
  Lock,
  MapPin,
  Share2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import {
  canShowProfilePhotos,
  formatCompactPresenceLabel,
} from '../profile/profileViewModel';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const INTEREST_ARM_MS = 4000;

const actionCircle =
  'h-[48px] w-[48px] sm:h-[52px] sm:w-[52px] rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_4px_16px_rgba(0,0,0,0.10)] inline-flex items-center justify-center disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] active:scale-[0.96] transition-transform';

const shareBtn =
  'h-10 w-10 sm:h-11 sm:w-11 rounded-full inline-flex items-center justify-center flex-shrink-0 text-[#4A0D1C] dark:text-[#e8e9f3] hover:bg-black/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] active:scale-[0.96] transition-transform';

const metaRow =
  'mt-1 text-[13px] sm:text-[14px] text-[#7A5C20] dark:text-[#8b8fa8] leading-snug flex items-center gap-1.5 min-w-0';

/**
 * Discover glance: photo on top (corner badges), name + work/location below.
 * Explicit “View full profile” for clarity (esp. older family users).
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
  onShare,
  onArmInterest,
  onConfirmInterest,
  onClearInterestArm,
  onAcceptInterest,
  onDenyInterest,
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
  const pendingIncoming =
    Boolean(match.interestReceived) && !Boolean(match.interestSent) && !Boolean(match.denied);
  const interestAccepted = Boolean(match.interestSent) && Boolean(match.interestReceived);

  const handleShareClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (onShare) onShare();
    else onOpen?.();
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
      {/* Photo on top — badges on corners */}
      <button
        type="button"
        onClick={onOpen}
        className={
          isHome
            ? 'relative w-full aspect-[4/5] max-h-[340px] overflow-hidden rounded-[20px] bg-[#E8DDD4] dark:bg-[#1c1f2e] shadow-[0_8px_24px_rgba(74,13,28,0.10)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] text-left'
            : 'relative w-full flex-1 min-h-[160px] overflow-hidden rounded-[22px] bg-[#E8DDD4] dark:bg-[#1c1f2e] shadow-[0_10px_32px_rgba(74,13,28,0.10)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.35)] text-left'
        }
        aria-label={`View ${displayName}'s full profile`}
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
            <Lock className="w-7 h-7 text-[#9A6B2F] dark:text-[#E8D5A3] mb-2" />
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

        <span
          className="absolute top-3 right-3 z-10 inline-flex items-center justify-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
          aria-label={match.verified ? 'Verified' : 'Not verified'}
        >
          {match.verified ? (
            <BadgeCheck className="w-8 h-8 text-white fill-[#22C55E]" strokeWidth={2} aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-8 h-8 text-white fill-[#EF4444]" strokeWidth={2} aria-hidden="true" />
          )}
        </span>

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

        {total > 1 ? (
          <span className="absolute bottom-3 right-3 z-10 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white pointer-events-none">
            {index + 1}/{total}
          </span>
        ) : null}
      </button>

      {/* Name + meta below photo */}
      <div className={`shrink-0 ${isHome ? 'mt-3 px-0.5' : 'mt-2.5'}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
            <h2 className={`${isHome ? 'text-[1.25rem] sm:text-[1.4rem]' : 'text-[1.4rem] sm:text-[1.65rem]'} font-semibold text-[#4A0D1C] dark:text-[#e8e9f3] leading-[1.15] tracking-tight truncate`}>
              {displayName}{match.age != null ? `, ${match.age}` : ''}
            </h2>
          </button>
          <button
            type="button"
            onClick={handleShareClick}
            className={`${shareBtn} relative z-10`}
            aria-label="Share profile"
          >
            <Share2 className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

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

        {/* Plain-language open cue — helps elders know the photo/name open the full profile */}
        <button
          type="button"
          onClick={onOpen}
          className="mt-1.5 inline-flex items-center gap-0.5 min-h-[36px] text-[14px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-md"
        >
          View full profile
          <ChevronRight className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      {/* Actions */}
      <div className={`shrink-0 ${isHome ? 'mt-3' : 'mt-2'} flex items-center gap-2.5`}>
        {match.skipped ? (
          <button
            type="button"
            disabled={skipPending}
            onClick={onHide}
            className="flex-1 min-h-[48px] sm:min-h-[52px] rounded-full text-sm font-semibold border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] text-[#4A0D1C] dark:text-[#e8e9f3]"
          >
            Unhide profile
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={skipPending}
              onClick={onHide}
              aria-label="Hide profile"
              className={`${actionCircle} text-[#6B7280] dark:text-[#9CA3AF]`}
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>

            <button
              type="button"
              disabled={shortlistPending}
              onClick={onToggleShortlist}
              aria-label={match.shortlisted ? 'Remove shortlist' : 'Shortlist'}
              className={`${actionCircle} ${
                match.shortlisted
                  ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B15]'
                  : 'text-[#F59E0B]'
              }`}
            >
              <BookmarkPlus className="w-5 h-5" strokeWidth={2} />
            </button>

            {pendingIncoming ? (
              <>
                <button
                  type="button"
                  disabled={interestPending}
                  onClick={onDenyInterest}
                  className="min-h-[48px] sm:min-h-[52px] px-3 rounded-full text-sm font-semibold border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] text-[#6B7280] dark:text-[#9CA3AF]"
                >
                  Deny
                </button>
                <button
                  type="button"
                  disabled={interestPending}
                  onClick={onAcceptInterest}
                  className={`flex-1 h-[48px] sm:h-[52px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)] ${
                    interestPending ? 'opacity-60' : 'active:scale-[0.98]'
                  }`}
                  style={{ background: PRIMARY_BTN }}
                >
                  <Handshake className="w-5 h-5" strokeWidth={2} />
                  {interestPending ? 'Accepting…' : 'Accept interest'}
                </button>
              </>
            ) : armed ? (
              <div className="flex-1 flex h-[48px] sm:h-[52px] rounded-full overflow-hidden border border-[#6B1428]/30 dark:border-[#E8D5A3]/25">
                <button
                  type="button"
                  disabled={interestPending}
                  onClick={onClearInterestArm}
                  className="w-12 flex items-center justify-center bg-[#F3EDE6] dark:bg-[#252a3f]"
                  aria-label="Cancel"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={interestPending}
                  onClick={onConfirmInterest}
                  className="relative flex-1 text-sm font-semibold text-white overflow-hidden"
                  style={{ background: PRIMARY_BTN }}
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5 justify-center">
                    <Handshake className="w-4 h-4" />
                    {interestPending
                      ? (interestArm.nextActive ? 'Sending…' : 'Removing…')
                      : interestArm.nextActive
                        ? 'Confirm'
                        : 'Remove'}
                  </span>
                  {!interestPending ? (
                    <motion.span
                      key={`arm-${match.id}-${interestArm.nextActive}`}
                      className="absolute bottom-0 left-0 h-1 bg-white/45"
                      initial={{ width: '100%' }}
                      animate={{ width: '0%' }}
                      transition={{ duration: INTEREST_ARM_MS / 1000, ease: 'linear' }}
                    />
                  ) : null}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={interestPending}
                onClick={onArmInterest}
                className={`flex-1 h-[48px] sm:h-[52px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                  match.interestSent
                    ? 'border border-[#22C55E]/35 bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
                    : 'text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)]'
                } ${interestPending ? 'opacity-60' : 'active:scale-[0.98]'}`}
                style={match.interestSent ? undefined : { background: PRIMARY_BTN }}
              >
                <Handshake className="w-5 h-5" strokeWidth={2} />
                {interestPending
                  ? 'Updating…'
                  : interestAccepted
                    ? 'Interest accepted'
                    : match.interestSent
                      ? 'Interest sent'
                      : 'Send interest'}
              </button>
            )}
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
