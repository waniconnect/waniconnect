import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, X } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { usePrefersReducedMotion } from '../profile/usePrefersReducedMotion';

const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428, #8B2540)';

/**
 * Bumble-style "It's a match!" celebration for mutual interest.
 * Theme kept maroon + gold. Shown only in the compact / PWA swipe flow.
 */
export function MatchCelebration({ open, otherName, otherPhoto, myInitials, onMessage, onClose }) {
  const reducedMotion = usePrefersReducedMotion();
  const firstName = String(otherName || '').trim().split(/\s+/)[0] || 'them';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="match-celebration"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? { duration: 0.01 } : { duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-6"
          style={{ background: 'linear-gradient(160deg, rgba(74,13,28,0.96), rgba(107,20,40,0.96))' }}
          role="dialog"
          aria-modal="true"
          aria-label="It's a match"
          onClick={onClose}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <motion.div
            className="w-full max-w-sm text-center"
            initial={reducedMotion ? false : { scale: 0.9, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0.01 } : { type: 'spring', damping: 20, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[#E8D5A3] font-semibold tracking-[0.2em] text-sm uppercase mb-2">
              Wani Connect
            </p>
            <h2 className="text-white text-4xl font-bold mb-1" style={{ fontFamily: 'Georgia, serif' }}>
              It’s a match!
            </h2>
            <p className="text-white/80 text-sm mb-8 leading-relaxed">
              You and {firstName} have both shown interest. Say hello and take the next step together.
            </p>

            <div className="flex items-center justify-center mb-8">
              <div className="w-28 h-28 rounded-full border-4 border-white/80 overflow-hidden bg-[#4A0D1C] rotate-[-6deg] shadow-xl">
                {otherPhoto ? (
                  <ImageWithFallback src={otherPhoto} alt={otherName || 'Match'} className="w-full h-full object-cover" />
                ) : (
                  <NoPhotoPlaceholder className="w-full h-full" showLabel={false} iconClassName="w-8 h-8" />
                )}
              </div>
              <div className="w-28 h-28 -ml-6 rounded-full border-4 border-[#E8D5A3] overflow-hidden bg-[#6B1428] rotate-[6deg] shadow-xl flex items-center justify-center">
                <span className="text-white text-3xl font-bold">{myInitials || 'You'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onMessage}
              className="w-full min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              <MessageCircle className="w-5 h-5" />
              Send a message
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] mt-3 rounded-2xl text-white/90 font-semibold text-base border border-white/30 hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Keep browsing
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
