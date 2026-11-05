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
 * Tracks visual viewport + keyboard state for mobile immersive chat.
 * Pins the shell to visualViewport so the header stays visible when the keyboard opens.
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
      // Android WebView/Gboard often reports a smaller shrink than iOS Safari.
      // 150px missed real keyboards; 100px still ignores tiny chrome jitter.
      const open = shrink > 100;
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

  return { frame, keyboardOpen };
}

/** @deprecated use useMobileChatViewport */
export function useKeyboardOpen(enabled) {
  const { keyboardOpen } = useMobileChatViewport(enabled);
  return keyboardOpen;
}
