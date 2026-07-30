import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { INTEREST_ARM_MS } from '../profile/profileViewModel';

/**
 * Rounded pill with Instagram-style progress stroke around the perimeter while arming.
 * Tap again while arming cancels (parent handles via onClick).
 */
export function InterestArmPill({
  onClick,
  disabled = false,
  arming = false,
  armKey = 0,
  armDurationMs = INTEREST_ARM_MS,
  className = '',
  style,
  ariaLabel,
  grow = true,
  children,
}) {
  const wrapRef = useRef(null);
  const gradId = useId().replace(/:/g, '');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stroke = 3;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const apply = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rx = Math.max(0, box.h / 2 - stroke / 2);
  const rw = Math.max(0, box.w - stroke);
  const rh = Math.max(0, box.h - stroke);

  return (
    <div
      ref={wrapRef}
      className={`relative min-w-0 ${grow ? 'flex-1' : 'flex-none'}`}
      style={{ minHeight: box.h || undefined }}
    >
      {arming && box.w > 0 && box.h > 0 ? (
        <svg
          className="absolute inset-0 pointer-events-none overflow-visible"
          width={box.w}
          height={box.h}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`pill-arm-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FACC15" />
              <stop offset="30%" stopColor="#F97316" />
              <stop offset="60%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <rect
            x={stroke / 2}
            y={stroke / 2}
            width={rw}
            height={rh}
            rx={rx}
            ry={rx}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-[#E8DDD4] dark:text-[#2d3148]"
            opacity={0.9}
          />
          <motion.rect
            key={`pill-arm-${armKey}`}
            x={stroke / 2}
            y={stroke / 2}
            width={rw}
            height={rh}
            rx={rx}
            ry={rx}
            fill="none"
            stroke={`url(#pill-arm-grad-${gradId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            initial={{ strokeDashoffset: 100 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: Math.max(armDurationMs, 1) / 1000, ease: 'linear' }}
          />
        </svg>
      ) : null}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-busy={arming || undefined}
        style={style}
        className={`relative z-[1] ${grow ? 'w-full' : 'w-auto'} h-[44px] rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${className}`}
      >
        {children}
      </button>
    </div>
  );
}
