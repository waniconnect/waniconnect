import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const SWIPE_THRESHOLD_PX = 48;

/**
 * Full-screen photo gallery for compact profile view (tap hero to open).
 */
export function ProfilePhotoLightbox({
  open,
  photos = [],
  photoIndex = 0,
  onPhotoIndexChange,
  onClose,
  fullName = '',
}) {
  const touchStartX = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const count = photos.length;
  const safeIndex = count > 0 ? ((photoIndex % count) + count) % count : 0;

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' && count > 1) go(1);
      if (e.key === 'ArrowLeft' && count > 1) go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, count, onClose]);

  const go = (delta) => {
    if (count < 2 || !onPhotoIndexChange) return;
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
    go(dx < 0 ? 1 : -1);
  };

  return (
    <AnimatePresence>
      {open && count > 0 ? (
        <motion.div
          key="profile-photo-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? { duration: 0.01 } : { duration: 0.2 }}
          className="fixed inset-0 z-[60] bg-black flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`${fullName || 'Profile'} photos`}
        >
          <div className="flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-white/90 hover:bg-white/10"
              aria-label="Close gallery"
            >
              <X className="w-6 h-6" />
            </button>
            <p className="text-sm font-medium text-white/90">
              {safeIndex + 1} / {count}
            </p>
            <span className="w-11" aria-hidden="true" />
          </div>

          <div
            className="flex-1 relative flex items-center justify-center min-h-0 px-1"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={photos[safeIndex] || safeIndex}
                className="absolute inset-0 flex items-center justify-center p-2"
                initial={reducedMotion ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
                transition={reducedMotion ? { duration: 0.01 } : { duration: 0.22 }}
              >
                <ImageWithFallback
                  src={photos[safeIndex]}
                  alt={`${fullName || 'Profile'} photo ${safeIndex + 1} of ${count}`}
                  className="max-w-full max-h-full object-contain"
                />
              </motion.div>
            </AnimatePresence>

            {count > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/40 text-white inline-flex items-center justify-center"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/40 text-white inline-flex items-center justify-center rotate-180"
                  aria-label="Next photo"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              </>
            ) : null}
          </div>

          {count > 1 ? (
            <div className="flex justify-center gap-1.5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {photos.map((_, i) => (
                <button
                  key={`lb-dot-${i}`}
                  type="button"
                  aria-label={`Go to photo ${i + 1}`}
                  aria-current={i === safeIndex ? 'true' : undefined}
                  onClick={() => onPhotoIndexChange?.(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/35'
                  }`}
                />
              ))}
            </div>
          ) : (
            <div className="pb-[max(1rem,env(safe-area-inset-bottom))]" />
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
