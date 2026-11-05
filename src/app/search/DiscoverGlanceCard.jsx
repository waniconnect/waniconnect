import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Bookmark,
  BookmarkPlus,
  Briefcase,
  Check,
  Eye,
  Handshake,
  MapPin,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { InterestSenderBadge } from '../matches/InterestSenderBadge';
import {
  FabCircleButton,
  InterestCircleButton,
} from '../profile/ProfilePwaStoryChrome';
import {
  canShowProfilePhotos,
  INTEREST_ARM_MS,
} from '../profile/profileViewModel';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const FAB_ICON = 'w-8 h-8';
const SWIPE_THRESHOLD_PX = 48;

const metaRow =
  'mt-1 text-[13px] sm:text-[14px] text-[#7A5C20] dark:text-muted-foreground leading-snug flex items-center gap-1.5 min-w-0';

/**
 * Discover glance: photo on top, name + age + verification, work/location,
 * ProfileView-style circular FAB actions (hide · shortlist · interest).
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
  const { t } = useTranslation();
  const isHome = variant === 'home';
  const canShowPhoto = canShowProfilePhotos({
    photoVisibility: match.photoVisibility,
    liked: match.liked,
    shortlisted: match.shortlisted,
    interestSent: match.interestSent,
  });

  const photos = Array.isArray(match.photos) && match.photos.length > 0
    ? match.photos.map((url) => String(url || '').trim()).filter(Boolean)
    : (match.photo ? [String(match.photo)] : []);
  const [photoIndex, setPhotoIndex] = useState(0);
  const touchStartX = useRef(null);
  const didSwipeRef = useRef(false);

  useEffect(() => {
    setPhotoIndex(0);
    didSwipeRef.current = false;
  }, [match.id]);

  const photoCount = Math.max(
    Number(match.photoCount) > 0 ? Number(match.photoCount) : 0,
    photos.length,
  );
  const swipeCount = photos.length;
  const safeIndex = swipeCount > 0 ? ((photoIndex % swipeCount) + swipeCount) % swipeCount : 0;
  const currentPhoto = photos[safeIndex] || null;

  const goPhoto = (delta) => {
    if (swipeCount < 2) return;
    setPhotoIndex((prev) => ((prev + delta) % swipeCount + swipeCount) % swipeCount);
  };

  const onPhotoTouchStart = (e) => {
    touchStartX.current = e.changedTouches?.[0]?.clientX ?? null;
  };

  const onPhotoTouchEnd = (e) => {
    if (touchStartX.current == null || swipeCount < 2) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (endX == null) return;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
    didSwipeRef.current = true;
    goPhoto(dx < 0 ? 1 : -1);
  };

  const handlePhotoOpen = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onOpen?.();
  };

  const armed = interestArm?.id === match.id;
  const armAction = armed ? interestArm.action : null;
  const occupation = String(match.occupation || '').trim();
  const companyName = String(match.companyName || '').trim();
  const workLine = [occupation, companyName].filter(Boolean).join(' · ');
  const location = String(match.location || '').trim();
  const firstName = String(match.name || '').split(' ')[0] || t('discover.card.them');
  const displayName = String(match.name || '').trim() || t('discover.card.unnamed');
  const showPresence = Boolean(match.showLastSeen);
  const visibleOnline = showPresence && online === true;
  let presenceText = '';
  if (showPresence) {
    if (visibleOnline) {
      presenceText = t('discover.card.activeNow');
    } else if (match.lastSeenAt) {
      const date = new Date(match.lastSeenAt);
      if (!Number.isNaN(date.getTime())) {
        const mins = Math.floor((Date.now() - date.getTime()) / 60000);
        if (mins < 1) presenceText = t('matches.time.justNow');
        else if (mins < 60) presenceText = t('matches.time.minutesAgo', { count: mins });
        else {
          const hours = Math.floor(mins / 60);
          if (hours < 24) presenceText = t('matches.time.hoursAgo', { count: hours });
          else {
            const days = Math.floor(hours / 24);
            if (days < 7) presenceText = t('matches.time.daysAgo', { count: days });
            else presenceText = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          }
        }
      }
    }
  }
  const pendingIncoming =
    Boolean(match.interestReceived) && !Boolean(match.interestSent);
  const interestAccepted = Boolean(match.interestSent) && Boolean(match.interestReceived);

  const interestArming = armed && (armAction === 'send' || armAction === 'revoke' || armAction === 'accept');
  const denyArming = armed && armAction === 'deny';

  const armHint = !armed
    ? null
    : armAction === 'deny'
      ? t('discover.card.denyingHint')
      : armAction === 'accept'
        ? t('discover.card.acceptingHint')
        : armAction === 'revoke'
          ? t('discover.card.revokingHint')
          : t('discover.card.sendingHint');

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

  const interestLabel = interestArming
    ? (armAction === 'accept'
      ? t('discover.card.acceptingArm')
      : armAction === 'revoke'
        ? t('discover.card.revokingArm')
        : t('discover.card.sendingArm'))
    : pendingIncoming
      ? t('discover.card.accept')
      : interestAccepted
        ? t('discover.card.matched')
        : match.interestSent
          ? t('discover.card.sent')
          : t('discover.card.send');

  return (
    <article
      data-discover-glance="card"
      className={
        isHome
          ? 'relative w-full flex flex-col overflow-hidden'
          : 'relative w-full h-full shrink-0 snap-start snap-always flex flex-col overflow-hidden bg-background px-4 pt-2 pb-1.5'
      }
    >
      <button
        type="button"
        onClick={handlePhotoOpen}
        onTouchStart={onPhotoTouchStart}
        onTouchEnd={onPhotoTouchEnd}
        className={
          isHome
            ? 'relative w-full aspect-[4/5] max-h-[340px] overflow-hidden rounded-[20px] bg-[#E8DDD4] dark:bg-card shadow-[0_8px_24px_rgba(74,13,28,0.10)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] text-left select-none'
            : 'relative w-full flex-1 min-h-[160px] overflow-hidden rounded-[22px] bg-[#E8DDD4] dark:bg-card shadow-[0_10px_32px_rgba(74,13,28,0.10)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.35)] text-left select-none'
        }
        aria-label={t('discover.card.openProfileAria', { name: displayName })}
      >
        {canShowPhoto ? (
          currentPhoto ? (
            <ImageWithFallback
              src={currentPhoto}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" />
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 bg-[#F3E7D3] dark:bg-[#2a2418]">
            <Handshake className="w-7 h-7 text-[#9A6B2F] dark:text-[#E8D5A3] mb-2" />
            <p className="text-sm font-semibold text-[#6B5344] dark:text-[#E8D5A3] text-center">
              {t('discover.card.photosUnlock')}
            </p>
            <p className="text-xs text-[#7A5C20] dark:text-muted-foreground text-center mt-1">
              {t('discover.card.sendToSeeMore', { name: firstName })}
            </p>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/40"
          aria-hidden="true"
        />

        {canShowPhoto && swipeCount > 1 ? (
          <div
            className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex gap-1"
            aria-hidden="true"
          >
            {photos.map((_, i) => (
              <span
                key={`seg-${i}`}
                className={`h-0.5 flex-1 rounded-full ${
                  i === safeIndex ? 'bg-white' : 'bg-white/35'
                }`}
              />
            ))}
          </div>
        ) : null}

        {showPresence && presenceText ? (
          <span
            className={`absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 h-7 max-w-[70%] rounded-full px-2.5 text-xs font-medium whitespace-nowrap backdrop-blur-sm ${
              visibleOnline
                ? 'bg-[#166534]/85 text-[#ECFDF3] border border-white/15'
                : 'bg-black/45 text-white/95 border border-white/10'
            }`}
          >
            {visibleOnline ? (
              <span className="w-1.5 h-1.5 rounded-full bg-[#86EFAC] flex-shrink-0" aria-hidden="true" />
            ) : null}
            <span className="truncate">{presenceText}</span>
          </span>
        ) : null}

        {(canShowPhoto ? swipeCount : photoCount) > 1 ? (
          <span className="absolute bottom-3 right-3 z-10 inline-flex items-center h-7 rounded-full px-2.5 text-xs font-semibold bg-black/45 text-white/95 border border-white/10 backdrop-blur-sm tabular-nums">
            {canShowPhoto && swipeCount > 0
              ? `${safeIndex + 1}/${swipeCount}`
              : `1/${photoCount}`}
          </span>
        ) : null}
      </button>

      <div className={`shrink-0 ${isHome ? 'mt-3 px-0.5' : 'mt-2.5'}`}>
        <button type="button" onClick={onOpen} className="w-full text-left">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className={`${isHome ? 'text-[1.25rem] sm:text-[1.4rem]' : 'text-[1.4rem] sm:text-[1.65rem]'} font-semibold text-[#4A0D1C] dark:text-foreground leading-[1.15] tracking-tight truncate min-w-0`}>
              {displayName}
              {match.age != null ? (
                <>
                  {', '}
                  <span className="tabular-nums">{match.age}</span>
                </>
              ) : null}
            </h2>
            {match.verified ? (
              <span className="flex-shrink-0 self-center" aria-label={t('discover.card.verified')}>
                <BadgeCheck
                  className="w-[1.05em] h-[1.05em] text-white fill-[#22C55E]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </span>
            ) : null}
          </div>
        </button>

        {workLine ? (
          <p className={metaRow}>
            <Briefcase className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
            <span className="truncate text-[#4A0D1C] dark:text-foreground font-medium">{workLine}</span>
          </p>
        ) : null}

        {location ? (
          <p className={metaRow}>
            <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </p>
        ) : null}

        {pendingIncoming && (match.interestReceivedFrom || match.interestSentBy) ? (
          <div className="mt-2">
            <InterestSenderBadge
              kind={match.interestReceivedFrom || match.interestSentBy}
              compact
            />
          </div>
        ) : null}
      </div>

      {armHint ? (
        <p className="shrink-0 mt-2 text-[12px] font-medium text-[#6B1428] dark:text-[#E8D5A3] leading-snug" role="status" aria-live="polite">
          {armHint}
        </p>
      ) : null}

      <div className={`shrink-0 ${isHome ? 'mt-3' : 'mt-2'} flex items-center ${match.skipped ? '' : 'justify-between'} gap-3 min-h-[76px]`}>
        {match.skipped ? (
          <FabCircleButton
            onClick={onHide}
            disabled={skipPending}
            ariaLabel={t('discover.card.unhide')}
            className="text-[#374151] dark:text-muted-foreground"
          >
            <Eye className={FAB_ICON} />
          </FabCircleButton>
        ) : (
          <>
            <FabCircleButton
              onClick={onHide}
              disabled={skipPending || armed}
              ariaLabel={t('discover.card.hide')}
              className="text-[#374151] dark:text-muted-foreground"
            >
              <X className={FAB_ICON} strokeWidth={2.25} />
            </FabCircleButton>

            <div className="flex items-center gap-3">
              <FabCircleButton
                onClick={onToggleShortlist}
                disabled={shortlistPending || armed}
                ariaLabel={match.shortlisted ? t('discover.card.removeShortlist') : t('discover.card.shortlist')}
                className={
                  match.shortlisted
                    ? 'text-[#F59E0B] border-[#F59E0B]/45'
                    : 'text-[#F59E0B]'
                }
              >
                {match.shortlisted ? (
                  <Bookmark className={`${FAB_ICON} fill-current`} aria-hidden="true" />
                ) : (
                  <BookmarkPlus className={FAB_ICON} aria-hidden="true" />
                )}
              </FabCircleButton>

              {pendingIncoming ? (
                <>
                  <InterestCircleButton
                    onClick={handleDenyClick}
                    disabled={interestPending}
                    ariaLabel={denyArming ? t('discover.card.denyingArm') : t('discover.card.deny')}
                    arming={denyArming}
                    armKey={interestArm?.armKey || 0}
                    armDurationMs={INTEREST_ARM_MS}
                    className="bg-[#FDF8F3]/95 dark:bg-[#121212]/95 text-[#B91C1C] border border-[#FECACA] dark:border-[#7f1d1d]/60 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
                  >
                    <Ban className={FAB_ICON} />
                  </InterestCircleButton>
                  <InterestCircleButton
                    onClick={handleInterestClick}
                    disabled={interestPending}
                    ariaLabel={
                      armAction === 'accept'
                        ? t('discover.card.acceptingArm')
                        : t('discover.card.accept')
                    }
                    arming={interestArming && armAction === 'accept'}
                    armKey={interestArm?.armKey || 0}
                    armDurationMs={INTEREST_ARM_MS}
                    className="bg-[#22C55E] text-white"
                  >
                    <Check className={FAB_ICON} strokeWidth={2.5} />
                  </InterestCircleButton>
                </>
              ) : (
                <InterestCircleButton
                  onClick={handleInterestClick}
                  disabled={interestPending}
                  ariaLabel={interestLabel}
                  arming={interestArming && (armAction === 'send' || armAction === 'revoke')}
                  armKey={interestArm?.armKey || 0}
                  armDurationMs={INTEREST_ARM_MS}
                  className={
                    !interestArming && match.interestSent
                      ? 'bg-[#22C55E] text-white'
                      : 'text-white'
                  }
                  style={
                    !interestArming && match.interestSent
                      ? undefined
                      : { background: PRIMARY_BTN }
                  }
                >
                  <Handshake className={FAB_ICON} strokeWidth={2} />
                </InterestCircleButton>
              )}
            </div>
          </>
        )}
      </div>

      {isHome ? null : total > 1 && index < total - 1 ? (
        <p className="shrink-0 mt-1.5 mb-0.5 text-center text-[11px] font-medium text-[#9CA3AF] dark:text-muted-foreground">
          {t('discover.card.scrollNext')}
        </p>
      ) : !isHome && total > 1 ? (
        <p className="shrink-0 mt-1.5 mb-0.5 text-center text-[11px] font-medium text-[#9CA3AF] dark:text-muted-foreground">
          {t('discover.card.seenEveryone')}
        </p>
      ) : !isHome ? (
        <div className="shrink-0 h-1.5" />
      ) : null}
    </article>
  );
}

export { INTEREST_ARM_MS as DISCOVER_INTEREST_ARM_MS };
