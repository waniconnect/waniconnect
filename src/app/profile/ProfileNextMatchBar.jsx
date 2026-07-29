import { useEffect, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

const PULL_THRESHOLD_PX = 88;

function displayName(fullName) {
  const text = String(fullName || '').trim();
  return text || 'Next profile';
}

function initialsFromName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

/**
 * Tal-style end-of-scroll next profile.
 * Lives in document flow (only after scrolling to the bottom) — not a mid-page floating bar.
 * Shows a single next name; pull up → release to navigate.
 */
export function ProfileNextMatchBar({
  nextName,
  nextPhotoUrl = null,
  onNext,
  reducedMotion = false,
}) {
  const startYRef = useRef(null);
  const [pullPx, setPullPx] = useState(0);
  const [armed, setArmed] = useState(false);
  const name = displayName(nextName);
  const initials = initialsFromName(nextName);

  useEffect(() => {
    setPullPx(0);
    setArmed(false);
    startYRef.current = null;
  }, [nextName]);

  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    startYRef.current = touch.clientY;
    setArmed(false);
  };

  const handleTouchMove = (event) => {
    if (startYRef.current == null) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    const delta = startYRef.current - touch.clientY;
    if (delta > 0) {
      const clamped = Math.min(delta, PULL_THRESHOLD_PX * 1.35);
      setPullPx(clamped);
      setArmed(clamped >= PULL_THRESHOLD_PX);
      if (clamped > 6) event.preventDefault();
    } else {
      setPullPx(0);
      setArmed(false);
    }
  };

  const handleTouchEnd = () => {
    const shouldGo = armed;
    startYRef.current = null;
    setPullPx(0);
    setArmed(false);
    if (shouldGo) onNext?.();
  };

  const lift = reducedMotion ? 0 : Math.min(pullPx * 0.35, 36);
  const progress = Math.min(1, pullPx / PULL_THRESHOLD_PX);

  return (
    <section
      data-profile-story-shell="next-match"
      className="pt-6 pb-2"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        className="flex flex-col items-center"
        style={{
          transform: lift ? `translateY(${-lift}px)` : undefined,
          transition: pullPx ? 'none' : 'transform 180ms ease-out',
        }}
      >
        <ChevronUp
          className={`w-5 h-5 text-[#6B5344] dark:text-[#9CA3AF] mb-2 ${armed && !reducedMotion ? 'animate-bounce' : ''}`}
          style={{ opacity: 0.55 + progress * 0.45 }}
          aria-hidden="true"
        />

        {/* Armed preview pill — single next person (Tal-style) */}
        <div
          className={`mb-3 transition-all duration-150 ${
            armed || pullPx > 24 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
          aria-hidden={!armed && pullPx <= 24}
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FDF8F3] dark:bg-[#252a3f] border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_8px_24px_rgba(0,0,0,0.12)] pl-1.5 pr-3.5 py-1.5">
            {nextPhotoUrl ? (
              <ImageWithFallback
                src={nextPhotoUrl}
                alt=""
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] text-xs font-semibold inline-flex items-center justify-center">
                {initials}
              </span>
            )}
            <span className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] max-w-[10rem] truncate">
              {name}
            </span>
          </div>
        </div>

        {/* Rest avatar (hidden once preview pill takes over) */}
        <div
          className={`mb-3 transition-opacity duration-150 ${
            armed || pullPx > 24 ? 'opacity-0 h-0 mb-0 overflow-hidden' : 'opacity-100'
          }`}
        >
          {nextPhotoUrl ? (
            <ImageWithFallback
              src={nextPhotoUrl}
              alt=""
              className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-[#1c1f2e] shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
            />
          ) : (
            <span className="w-12 h-12 rounded-full bg-[#6B1428] text-white text-sm font-semibold inline-flex items-center justify-center shadow-[0_4px_16px_rgba(107,20,40,0.25)]">
              {initials}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onNext}
          className="w-full max-w-md min-h-[52px] rounded-full px-5 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2"
          style={{ background: armed ? '#1A1A1A' : 'linear-gradient(135deg, #1A1A1A, #3D0F1A)' }}
          aria-label={armed ? `Release for ${name}` : `Pull up for ${name}`}
        >
          {armed ? `Release for ${name}` : `Pull up for ${name}`}
        </button>
      </div>
    </section>
  );
}
