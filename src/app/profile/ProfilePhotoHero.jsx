import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck, Bookmark, BookmarkPlus, Briefcase, Camera, ChevronLeft, ChevronRight,
  EllipsisVertical, GraduationCap, MapPin, RotateCcw, Settings, UserPen,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const SWIPE_THRESHOLD_PX = 48;

const frostBtn =
  'w-12 h-12 rounded-full bg-black/45 backdrop-blur-md text-white shadow-[0_4px_16px_rgba(0,0,0,0.28)] inline-flex items-center justify-center disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70';
const frostIcon = 'w-6 h-6';
const frostIconLg = 'w-7 h-7';

/**
 * Photo-first hero for Profile View.
 * Compact/PWA (datingCard): Tal full-bleed photo — chrome on image, identity on sheet below.
 * Desktop: chevrons + thumbnail filmstrip + identity overlay retained.
 */
export function ProfilePhotoHero({
  photos = [],
  photoIndex = 0,
  onPhotoIndexChange,
  canShowPhotos = true,
  photoVisibility = 'CANDIDATES',
  isMatch = false,
  fullName = '',
  age = null,
  location = null,
  occupation = null,
  education = null,
  verified = false,
  online = false,
  datingCard = false,
  onRewind = null,
  canRewind = false,
  onBack = null,
  onPhotoOpen = null,
  onOpenMore = null,
  onShortlist = null,
  shortlisted = false,
  moreDisabled = false,
  shortlistDisabled = false,
  isOwnProfile = false,
  onEdit = null,
  onSettings = null,
  goBackLabel,
  editLabel,
  settingsLabel,
}) {
  const { t } = useTranslation();
  const resolvedGoBack = goBackLabel ?? t('profileView.goBack');
  const resolvedEdit = editLabel ?? t('profileView.editProfile');
  const resolvedSettings = settingsLabel ?? t('profileView.photo.settings');
  const touchStartX = useRef(null);
  const didSwipeRef = useRef(false);
  const reducedMotion = usePrefersReducedMotion();
  const [swipeHintVisible, setSwipeHintVisible] = useState(false);
  const count = photos.length;
  const safeIndex = count > 0 ? ((photoIndex % count) + count) % count : 0;

  useEffect(() => {
    if (!datingCard || count < 2) {
      setSwipeHintVisible(false);
      return undefined;
    }
    setSwipeHintVisible(true);
    const timer = window.setTimeout(() => setSwipeHintVisible(false), 5000);
    return () => window.clearTimeout(timer);
  }, [datingCard, count, fullName]);

  const go = (delta) => {
    if (count < 2 || !onPhotoIndexChange) return;
    setSwipeHintVisible(false);
    onPhotoIndexChange((safeIndex + delta + count) % count);
  };

  const onTouchStart = (e) => {
    touchStartX.current = e.changedTouches?.[0]?.clientX ?? null;
  };

  const onTouchEnd = (e) => {
    if (touchStartX.current == null || count < 2) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (endX == null) return;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
    didSwipeRef.current = true;
    go(dx < 0 ? 1 : -1);
  };

  const handlePhotoActivate = () => {
    if (!datingCard || !canShowPhotos || count < 1 || !onPhotoOpen) return;
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onPhotoOpen();
  };

  const shellClass = datingCard
    ? 'overflow-hidden rounded-none bg-transparent mx-0'
    : 'bg-card overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none rounded-none sm:rounded-2xl -mx-3 sm:mx-0 border-0 sm:border sm:border-[#E8DDD4] dark:sm:border-border';

  return (
    <div className={shellClass} data-profile-story-shell={datingCard ? 'photo-hero' : undefined}>
      <div
        className={`relative select-none ${datingCard && canShowPhotos && count > 0 && onPhotoOpen ? 'cursor-pointer' : ''}`}
        style={{ aspectRatio: datingCard ? '3/3.85' : '3/4' }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={datingCard && canShowPhotos && count > 0 && onPhotoOpen ? handlePhotoActivate : undefined}
        onKeyDown={datingCard && onPhotoOpen ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePhotoActivate(); } } : undefined}
        role={datingCard && onPhotoOpen ? 'button' : undefined}
        tabIndex={datingCard && onPhotoOpen ? 0 : undefined}
        aria-label={datingCard && onPhotoOpen ? t('profileView.photo.viewFullPhotos') : undefined}
      >
        {canShowPhotos ? (
          count > 0 ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={photos[safeIndex] || safeIndex}
                className="absolute inset-0"
                initial={reducedMotion ? false : { opacity: 0.35 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                transition={reducedMotion ? { duration: 0.01 } : { duration: 0.22, ease: 'easeOut' }}
              >
                <ImageWithFallback
                  src={photos[safeIndex]}
                  alt={t('profileView.photo.photoOf', {
                    name: fullName || 'Profile',
                    index: safeIndex + 1,
                    total: count,
                  })}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </AnimatePresence>
          ) : (
            <NoPhotoPlaceholder className="w-full h-full" iconClassName="w-14 h-14" />
          )
        ) : (
          <PhotoVisibilityPlaceholder
            photoVisibility={photoVisibility}
            isMatch={isMatch}
            className="w-full h-full"
          />
        )}

        {canShowPhotos && count > 0 && (
          <>
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {t('profileView.photo.photoLive', { index: safeIndex + 1, total: count })}
            </div>

            {count > 1 && (
              <div
                className={`absolute inset-x-4 flex gap-1.5 z-10 ${
                  datingCard ? 'bottom-4' : 'top-3'
                }`}
              >
                {photos.map((_, i) => (
                  <button
                    key={`dot-${i}`}
                    type="button"
                    aria-label={t('profileView.photo.goToPhoto', { index: i + 1 })}
                    aria-current={i === safeIndex ? 'true' : undefined}
                    onClick={() => {
                      setSwipeHintVisible(false);
                      onPhotoIndexChange?.(i);
                    }}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i === safeIndex ? 'bg-white' : 'bg-white/35'
                    }`}
                  />
                ))}
              </div>
            )}

            {datingCard && count > 1 && swipeHintVisible && safeIndex === 0 ? (
              <div className="absolute bottom-10 inset-x-0 flex justify-center z-10 pointer-events-none">
                <span className="text-xs font-medium text-white/95 bg-black/45 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  {t('profileView.photo.swipeMore')}
                </span>
              </div>
            ) : null}

            {!datingCard && (
              <div className="absolute top-3 right-3 hidden sm:flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full z-10">
                <Camera className="w-3 h-3 text-white" />
                <span className="text-xs text-white">{safeIndex + 1}/{count}</span>
              </div>
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  className="absolute inset-y-0 left-0 w-1/3 z-[5] sm:hidden"
                  aria-label={t('profileView.photo.prevPhoto')}
                  onClick={() => go(-1)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 w-1/3 z-[5] sm:hidden"
                  aria-label={t('profileView.photo.nextPhoto')}
                  onClick={() => go(1)}
                />
              </>
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full items-center justify-center text-white transition-colors z-10"
                  aria-label={t('profileView.photo.prevPhoto')}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full items-center justify-center text-white transition-colors z-10"
                  aria-label={t('profileView.photo.nextPhoto')}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </>
        )}

        {/* Tal on-photo chrome (compact) */}
        {datingCard ? (
          <div
            className="absolute inset-x-0 top-0 z-20 flex items-start justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none"
          >
            <div className="flex items-center gap-2.5 pointer-events-auto">
              {!isOwnProfile && onBack ? (
                <button type="button" onClick={(e) => { e.stopPropagation(); onBack(); }} className={frostBtn} aria-label={resolvedGoBack}>
                  <ChevronLeft className={frostIconLg} strokeWidth={2.25} />
                </button>
              ) : null}
              {!isOwnProfile && canRewind && onRewind ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onRewind(); }}
                  className={frostBtn}
                  aria-label={t('profileView.photo.rewind')}
                  title={t('profileView.photo.rewind')}
                >
                  <RotateCcw className={frostIcon} strokeWidth={2.25} />
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5 pointer-events-auto">
              {isOwnProfile ? (
                <>
                  {onEdit ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onEdit(); }}
                      className={frostBtn}
                      aria-label={resolvedEdit}
                    >
                      <UserPen className={frostIcon} strokeWidth={2} aria-hidden="true" />
                    </button>
                  ) : null}
                  {onSettings ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onSettings(); }}
                      className={frostBtn}
                      aria-label={resolvedSettings}
                    >
                      <Settings className={frostIcon} strokeWidth={2} aria-hidden="true" />
                    </button>
                  ) : null}
                </>
              ) : (
                <>
                  {onShortlist ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onShortlist(); }}
                      disabled={shortlistDisabled}
                      aria-label={shortlisted ? t('profileView.photo.shortlisted') : t('profileView.photo.shortlist')}
                      aria-pressed={shortlisted}
                      className={`${frostBtn} ${
                        shortlisted
                          ? 'bg-[#F59E0B] text-white ring-2 ring-[#F59E0B]/50'
                          : ''
                      }`}
                    >
                      {shortlisted ? (
                        <Bookmark className={`${frostIcon} fill-current`} aria-hidden="true" />
                      ) : (
                        <BookmarkPlus className={frostIcon} aria-hidden="true" />
                      )}
                    </button>
                  ) : null}
                  {onOpenMore ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onOpenMore(); }}
                      disabled={moreDisabled}
                      aria-label={t('profileView.photo.moreOptions')}
                      className={frostBtn}
                    >
                      <EllipsisVertical className={frostIcon} strokeWidth={2} />
                    </button>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : null}

        {/* Soft fade so overlapping sheet blends */}
        {datingCard ? (
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 via-black/20 to-transparent pointer-events-none z-[1]" />
        ) : (
          <>
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none z-[1]" />
            <div className="absolute bottom-4 left-4 right-4 pointer-events-none z-[2]">
              <div className="flex items-center gap-2 min-w-0">
                <SingleLineFitText
                  as="h2"
                  className="flex-1 text-white text-2xl sm:text-3xl font-bold leading-tight"
                  minFontPx={16}
                >
                  {fullName}{age ? `, ${age}` : ''}
                </SingleLineFitText>
                {verified ? (
                  <BadgeCheck className="w-6 h-6 flex-shrink-0 text-white fill-[#22C55E]" aria-label={t('profileView.photo.verified')} />
                ) : null}
              </div>
              {occupation ? (
                <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
                  <Briefcase className="w-3.5 h-3.5 text-white/85 flex-shrink-0" />
                  <SingleLineFitText as="span" className="flex-1 text-white/90 text-sm" minFontPx={10} title={occupation}>
                    {occupation}
                  </SingleLineFitText>
                </div>
              ) : null}
              {education ? (
                <div className="flex items-center gap-1.5 mt-1 min-w-0">
                  <GraduationCap className="w-3.5 h-3.5 text-white/85 flex-shrink-0" />
                  <SingleLineFitText as="span" className="flex-1 text-white/85 text-sm" minFontPx={10} title={education}>
                    {education}
                  </SingleLineFitText>
                </div>
              ) : null}
              <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-white/85 flex-shrink-0" />
                <SingleLineFitText
                  as="span"
                  className="flex-1 text-white/85 text-sm sm:text-base"
                  minFontPx={10}
                  title={location || t('profileView.photo.locationNotSet')}
                >
                  {location || t('profileView.photo.locationNotSet')}
                </SingleLineFitText>
              </div>
            </div>
          </>
        )}
      </div>

      {canShowPhotos && count > 1 && !datingCard && (
        <div className="hidden sm:flex gap-2 p-3 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] border-t border-[#E8DDD4] dark:border-border">
          {photos.map((photo, i) => (
            <button
              key={`thumb-${i}`}
              type="button"
              onClick={() => onPhotoIndexChange?.(i)}
              className={`relative flex-shrink-0 w-16 snap-start rounded-lg overflow-hidden border-2 transition-colors ${
                i === safeIndex
                  ? 'border-[#6B1428] dark:border-[#E8D5A3]'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              style={{ aspectRatio: '1' }}
              aria-label={t('profileView.photo.goToPhoto', { index: i + 1 })}
            >
              <ImageWithFallback src={photo} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
