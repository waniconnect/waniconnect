import { useEffect, useRef } from 'react';
import { INTERACTIONS_CHANGED_EVENT } from '../services/interactionsService';

/**
 * Subscribe to interest / shortlist / hide / deny changes from any screen.
 * Debounces bursts (e.g. accept = SKIP off + INTEREST on) into one callback.
 */
export function useInteractionsChanged(onChange, options = {}) {
  const { debounceMs = 80 } = options;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let timer = null;
    const handle = (event) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        try {
          onChangeRef.current?.(event?.detail || {});
        } catch {
          // ignore listener errors so one screen cannot break others
        }
      }, debounceMs);
    };
    window.addEventListener(INTERACTIONS_CHANGED_EVENT, handle);
    return () => {
      window.removeEventListener(INTERACTIONS_CHANGED_EVENT, handle);
      if (timer) clearTimeout(timer);
    };
  }, [debounceMs]);
}
