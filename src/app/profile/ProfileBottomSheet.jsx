import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Mobile-first sheet with Escape + basic focus trap (Phase 5 a11y).
 */
export function ProfileBottomSheet({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'sm:max-w-md',
  labelledBy,
}) {
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    const panel = panelRef.current;
    const focusables = panel ? Array.from(panel.querySelectorAll(FOCUSABLE)) : [];
    const first = focusables[0];
    window.setTimeout(() => first?.focus?.(), 30);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const nodes = Array.from(panel.querySelectorAll(FOCUSABLE));
      if (!nodes.length) return;
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === firstNode) {
        e.preventDefault();
        lastNode.focus();
      } else if (!e.shiftKey && document.activeElement === lastNode) {
        e.preventDefault();
        firstNode.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  const panelTransition = reducedMotion
    ? { duration: 0.01 }
    : { type: 'spring', damping: 28, stiffness: 320 };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="profile-bottom-sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? { duration: 0.01 } : undefined}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={reducedMotion ? false : { y: 40, opacity: 0.96 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 48, opacity: 0 }}
            transition={panelTransition}
            className={`bg-[#FDF8F3] dark:bg-[#1c1f2e] w-full ${maxWidthClass} rounded-t-3xl sm:rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] max-h-[min(92vh,920px)] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#FDF8F3] dark:bg-[#1c1f2e] pt-3 px-5 sm:px-6">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D1D5DB] dark:bg-[#3d4460] sm:hidden" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3 pb-3">
                {title ? (
                  <h3 id={labelledBy} className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-lg">
                    {title}
                  </h3>
                ) : <span />}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F7EFE6] dark:hover:bg-[#252a3f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="px-5 sm:px-6 pb-5 sm:pb-6">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
