import { useEffect, useLayoutEffect, useRef, useState } from 'react';

function isMobileChatViewport() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;
}

function readVisualFrame() {
  if (typeof window === 'undefined' || !isMobileChatViewport()) return null;
  const vv = window.visualViewport;
  if (!vv) {
    return {
      top: 0,
      left: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    };
  }
  return {
    top: Math.round(vv.offsetTop),
    left: Math.round(vv.offsetLeft),
    width: Math.round(vv.width),
    height: Math.round(vv.height),
  };
}

/**
 * Mobile chat / sheet viewport helper.
 *
 * Keyboard ownership:
 * - Android Play WebView shell: native IME padding on the root (WaniEdgeToEdge) —
 *   the WebView already sits above Gboard; do NOT invent or subtract keyboard height here.
 * - Browser / iOS: rely on visualViewport shrink only. When VV height drops vs baseline,
 *   pin the shell to vv.height so the composer stays visible.
 *
 * Never guess keyboard height (that caused the floating-composer / grey-void bug).
 */
export function useMobileChatViewport(active) {
  const [frame, setFrame] = useState(() => (active ? readVisualFrame() : null));
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const baselineRef = useRef(null);

  useLayoutEffect(() => {
    if (!active || !isMobileChatViewport()) {
      setFrame(null);
      return;
    }
    setFrame(readVisualFrame());
  }, [active]);

  useEffect(() => {
    if (!active || !isMobileChatViewport()) {
      baselineRef.current = null;
      setKeyboardOpen(false);
      document.documentElement.removeAttribute('data-keyboard-open');
      document.documentElement.removeAttribute('data-vv-offset');
      return undefined;
    }

    const vv = window.visualViewport;
    if (!vv) return undefined;

    const captureBaseline = () => {
      baselineRef.current = vv.height;
    };

    captureBaseline();
    const baselineTimer = window.setTimeout(captureBaseline, 400);

    const sync = () => {
      if (!isMobileChatViewport()) return;

      const top = Math.round(vv.offsetTop);
      setFrame({
        top,
        left: Math.round(vv.offsetLeft),
        width: Math.round(vv.width),
        height: Math.round(vv.height),
      });

      if (top > 8) {
        document.documentElement.setAttribute('data-vv-offset', 'true');
      } else {
        document.documentElement.removeAttribute('data-vv-offset');
      }

      const baseline = baselineRef.current ?? vv.height;
      const shrink = baseline - vv.height;
      // Real VV shrink only — no Android % guess, no VirtualKeyboard overlaysContent.
      const open = shrink > 120;
      setKeyboardOpen(open);
      if (open) {
        document.documentElement.setAttribute('data-keyboard-open', 'true');
      } else {
        document.documentElement.removeAttribute('data-keyboard-open');
        baselineRef.current = vv.height;
      }
    };

    const preventLayoutScroll = () => {
      sync();
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', preventLayoutScroll);
    window.addEventListener('scroll', preventLayoutScroll, { passive: true });
    window.addEventListener('orientationchange', () => {
      window.setTimeout(() => {
        captureBaseline();
        sync();
      }, 400);
    });

    return () => {
      window.clearTimeout(baselineTimer);
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', preventLayoutScroll);
      window.removeEventListener('scroll', preventLayoutScroll);
      document.documentElement.removeAttribute('data-keyboard-open');
      document.documentElement.removeAttribute('data-vv-offset');
    };
  }, [active]);

  return { frame, keyboardOpen, keyboardInset: 0 };
}

/** @deprecated use useMobileChatViewport */
export function useKeyboardOpen(enabled) {
  const { keyboardOpen } = useMobileChatViewport(enabled);
  return keyboardOpen;
}
