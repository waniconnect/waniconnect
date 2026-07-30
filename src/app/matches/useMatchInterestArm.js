import { useCallback, useEffect, useRef, useState } from 'react';
import { INTEREST_ARM_MS } from '../profile/profileViewModel';

/**
 * Shared interest-arm timer for Matches list rows (same pattern as Discover).
 */
export function useMatchInterestArm() {
  const [interestArm, setInterestArm] = useState(null);
  const timerRef = useRef(null);

  const clearInterestArm = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setInterestArm(null);
  }, []);

  const scheduleArm = useCallback((profileId, action, onCommit) => {
    if (!profileId) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    const armKey = Date.now();
    setInterestArm({ profileId, action, armKey });
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setInterestArm(null);
      onCommit?.();
    }, INTEREST_ARM_MS);
  }, []);

  const armAction = useCallback((profileId, action, onCommit) => {
    if (!profileId) return;
    if (interestArm?.profileId === profileId && interestArm?.action === action) {
      clearInterestArm();
      return;
    }
    if (interestArm) clearInterestArm();
    scheduleArm(profileId, action, onCommit);
  }, [interestArm, clearInterestArm, scheduleArm]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const isArming = useCallback(
    (profileId, action) => interestArm?.profileId === profileId && interestArm?.action === action,
    [interestArm],
  );

  return {
    interestArm,
    clearInterestArm,
    armAction,
    isArming,
  };
}
