import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { X } from 'lucide-react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { PROFILE_SECTION_TITLE_CLASS } from './profileTypography';

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

const DRAG_CLOSE_OFFSET_PX = 96;
const DRAG_CLOSE_VELOCITY = 450;

/**
 * Mobile-first sheet with swipe-down dismiss, Escape + basic focus trap (Phase 5 a11y).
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
  const dragControls = useDragControls();

  const startSheetDrag = useCallback((event) => {
    if (reducedMotion) return;
    const target = event.target;
    if (target instanceof Element && target.closest('button, a, input, textarea, select, label')) {
      return;
    }
    dragControls.start(event);
  }, [dragControls, reducedMotion]);

  const handleDragEnd = useCallback((_, info) => {
    if (info.offset.y > DRAG_CLOSE_OFFSET_PX || info.velocity.y > DRAG_CLOSE_VELOCITY) {
      onClose?.();
    }
  }, [onClose]);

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
            drag={reducedMotion ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            initial={reducedMotion ? false : { y: 40, opacity: 0.96 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 48, opacity: 0 }}
            transition={panelTransition}
            className={`bg-[#FDF8F3] dark:bg-card w-full ${maxWidthClass} rounded-t-3xl sm:rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] max-h-[min(92vh,920px)] flex flex-col pb-[max(1rem,env(safe-area-inset-bottom))]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="shrink-0 sticky top-0 z-10 bg-[#FDF8F3] dark:bg-card pt-3 px-5 sm:px-6 touch-none cursor-grab active:cursor-grabbing"
              onPointerDown={startSheetDrag}
            >
              <div
                className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D1D5DB] dark:bg-elevated sm:hidden"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-3 pb-3">
                {title ? (
                  <h3 id={labelledBy} className={PROFILE_SECTION_TITLE_CLASS}>
                    {title}
                  </h3>
                ) : <span />}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#4B5563] dark:text-muted-foreground hover:bg-[#F7EFE6] dark:hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2 cursor-pointer touch-auto"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 pb-5 sm:pb-6">
              {children}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
