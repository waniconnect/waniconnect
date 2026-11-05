import { useEffect, useLayoutEffect, useRef, useState } from 'react';

function isMobileChatViewport() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;
}

function isAndroidUa() {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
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

function isEditableFocused() {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable === true;
}

/**
 * Keyboard inset in CSS pixels. Android WebView often overlays Gboard without
 * shrinking visualViewport (esp. edge-to-edge / pre-M139). Signals, in order:
 * 1) VirtualKeyboard API boundingRect / env(keyboard-inset-*)
 * 2) Native bridge window.__waniImeInsetPx (only if shell does NOT pad — usually 0)
 * 3) visualViewport height shrink vs baseline
 * 4) layout↔visual gap while an editable is focused
 * 5) Android focus heuristic when nothing else reports an inset (old Play WebView)
 */
function readKeyboardInset(vv, baseline, androidFocusFallback) {
  let inset = 0;

  if (typeof window !== 'undefined' && typeof window.__waniImeInsetPx === 'number') {
    inset = Math.max(inset, Math.round(window.__waniImeInsetPx));
  }

  try {
    const vk = typeof navigator !== 'undefined' ? navigator.virtualKeyboard : null;
    const h = vk?.boundingRect?.height;
    if (typeof h === 'number' && h > 0) {
      inset = Math.max(inset, Math.round(h));
    }
  } catch {
    /* VirtualKeyboard may throw on unsupported WebViews */
  }

  if (vv) {
    const base = baseline ?? vv.height;
    const shrink = base - vv.height;
    if (shrink > 48) {
      inset = Math.max(inset, Math.round(shrink));
    }

    const gap = Math.round(window.innerHeight - vv.offsetTop - vv.height);
    if (gap > 48 && isEditableFocused()) {
      inset = Math.max(inset, gap);
    }
  }

  // Old Android WebView: keyboard overlays, VV unchanged, no VK API.
  // Native shell with IME padding sets __waniNativeImePadded and we must not guess.
  const nativePadded = typeof window !== 'undefined' && window.__waniNativeImePadded === true;
  if (
    androidFocusFallback > 0
    && inset < 48
    && !nativePadded
    && isEditableFocused()
    && isAndroidUa()
  ) {
    inset = Math.max(inset, androidFocusFallback);
  }

  return inset;
}

/**
 * Tracks visual viewport + keyboard inset for mobile immersive chat / sheets.
 * Pins the shell to the visible area so the composer stays above Gboard.
 */
export function useMobileChatViewport(active) {
  const [frame, setFrame] = useState(() => (active ? readVisualFrame() : null));
  const [keyboardInset, setKeyboardInset] = useState(0);
  const baselineRef = useRef(null);
  const androidFallbackRef = useRef(0);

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
      androidFallbackRef.current = 0;
      setKeyboardInset(0);
      document.documentElement.removeAttribute('data-keyboard-open');
      document.documentElement.removeAttribute('data-vv-offset');
      document.documentElement.style.removeProperty('--wani-keyboard-inset');
      try {
        if (navigator.virtualKeyboard) {
          navigator.virtualKeyboard.overlaysContent = false;
        }
      } catch {
        /* ignore */
      }
      return undefined;
    }

    const vv = window.visualViewport;
    const vk = navigator.virtualKeyboard;

    // Overlay mode: browser reports keyboard-inset-* / geometrychange instead of
    // (unreliably) resizing the layout viewport — critical for Android chat UIs.
    try {
      if (vk) vk.overlaysContent = true;
    } catch {
      /* ignore */
    }

    const captureBaseline = () => {
      if (vv && !isEditableFocused()) {
        baselineRef.current = vv.height;
      } else if (vv && baselineRef.current == null) {
        baselineRef.current = vv.height;
      }
    };

    captureBaseline();
    const baselineTimer = window.setTimeout(captureBaseline, 400);

    const sync = () => {
      if (!isMobileChatViewport()) return;

      const nextFrame = readVisualFrame();
      if (nextFrame) {
        setFrame(nextFrame);
        if (nextFrame.top > 8) {
          document.documentElement.setAttribute('data-vv-offset', 'true');
        } else {
          document.documentElement.removeAttribute('data-vv-offset');
        }
      }

      const inset = readKeyboardInset(
        vv,
        baselineRef.current,
        androidFallbackRef.current,
      );
      setKeyboardInset(inset);
      document.documentElement.style.setProperty('--wani-keyboard-inset', `${inset}px`);

      const open = inset > 48;
      if (open) {
        document.documentElement.setAttribute('data-keyboard-open', 'true');
      } else {
        document.documentElement.removeAttribute('data-keyboard-open');
        if (!isEditableFocused() && vv) {
          baselineRef.current = vv.height;
        }
      }
    };

    const preventLayoutScroll = () => {
      sync();
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    let focusFallbackTimer = 0;
    const onFocusChange = () => {
      if (isEditableFocused() && isAndroidUa()) {
        // Delay: give VV / VK a chance to report real geometry first.
        window.clearTimeout(focusFallbackTimer);
        focusFallbackTimer = window.setTimeout(() => {
          if (!isEditableFocused()) return;
          const measured = readKeyboardInset(vv, baselineRef.current, 0);
          if (measured < 48 && window.__waniNativeImePadded !== true) {
            // Typical Gboard portrait share of screen; clamps keep tiny phones usable.
            const guess = Math.min(
              420,
              Math.max(240, Math.round(window.innerHeight * 0.42)),
            );
            androidFallbackRef.current = guess;
          }
          sync();
        }, 180);
      } else {
        androidFallbackRef.current = 0;
        window.clearTimeout(focusFallbackTimer);
      }
      window.requestAnimationFrame(sync);
      window.setTimeout(sync, 50);
      window.setTimeout(sync, 280);
    };

    sync();
    if (vv) {
      vv.addEventListener('resize', sync);
      vv.addEventListener('scroll', preventLayoutScroll);
    }
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', preventLayoutScroll, { passive: true });
    document.addEventListener('focusin', onFocusChange);
    document.addEventListener('focusout', onFocusChange);
    window.addEventListener('wani-ime', sync);
    try {
      vk?.addEventListener?.('geometrychange', sync);
    } catch {
      /* ignore */
    }
    window.addEventListener('orientationchange', () => {
      window.setTimeout(() => {
        captureBaseline();
        sync();
      }, 400);
    });

    return () => {
      window.clearTimeout(baselineTimer);
      window.clearTimeout(focusFallbackTimer);
      androidFallbackRef.current = 0;
      if (vv) {
        vv.removeEventListener('resize', sync);
        vv.removeEventListener('scroll', preventLayoutScroll);
      }
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', preventLayoutScroll);
      document.removeEventListener('focusin', onFocusChange);
      document.removeEventListener('focusout', onFocusChange);
      window.removeEventListener('wani-ime', sync);
      try {
        vk?.removeEventListener?.('geometrychange', sync);
        if (vk) vk.overlaysContent = false;
      } catch {
        /* ignore */
      }
      document.documentElement.removeAttribute('data-keyboard-open');
      document.documentElement.removeAttribute('data-vv-offset');
      document.documentElement.style.removeProperty('--wani-keyboard-inset');
    };
  }, [active]);

  return {
    frame,
    keyboardInset,
    keyboardOpen: keyboardInset > 48,
  };
}

/** @deprecated use useMobileChatViewport */
export function useKeyboardOpen(enabled) {
  const { keyboardOpen } = useMobileChatViewport(enabled);
  return keyboardOpen;
}
