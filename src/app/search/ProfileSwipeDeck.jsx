import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import {
  BadgeCheck,
  Briefcase,
  GraduationCap,
  Heart,
  Info,
  MapPin,
  RotateCcw,
  Sparkles,
  Star,
  Handshake,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { usePrefersReducedMotion } from '../profile/usePrefersReducedMotion';

const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428, #8B2540)';
const SWIPE_DISTANCE = 120;
const SWIPE_VELOCITY = 520;

const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';

function CardChips({ match }) {
  const chips = [];
  if (match.occupation) chips.push({ icon: Briefcase, text: match.occupation });
  const edu = [match.education, match.collegeName].filter(Boolean).join(' · ');
  if (edu) chips.push({ icon: GraduationCap, text: edu });
  if (match.height) chips.push({ text: match.height });
  if (match.maritalStatus) chips.push({ text: match.maritalStatus });
  if (match.gotra) chips.push({ text: match.gotra });
  if (match.diet) chips.push({ text: match.diet });

  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2.5">
      {chips.slice(0, 4).map((chip, i) => {
        const Icon = chip.icon;
        return (
          <span
            key={i}
            className="inline-flex items-center gap-1 max-w-full rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-white"
          >
            {Icon ? <Icon className="w-3 h-3 flex-shrink-0" /> : null}
            <span className="truncate">{chip.text}</span>
          </span>
        );
      })}
    </div>
  );
}

function DeckCardFace({ match, online, onOpen }) {
  const canShowPhoto = canShowProfilePhotos({
    photoVisibility: match.photoVisibility,
    liked: match.liked,
    shortlisted: match.shortlisted,
    interestSent: match.interestSent,
  });

  return (
    <div className="absolute inset-0 rounded-[26px] overflow-hidden bg-[#1c1f2e]">
      {canShowPhoto ? (
        match.photo ? (
          <ImageWithFallback src={match.photo} alt={match.name} className="w-full h-full object-cover" />
        ) : (
          <NoPhotoPlaceholder className="w-full h-full" />
        )
      ) : (
        <div className="w-full h-full bg-[#FEF3C7] dark:bg-[#3d3420] flex flex-col items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-[#92400E]/15 flex items-center justify-center mb-2">
            <Sparkles className="w-6 h-6 text-[#92400E] dark:text-[#E8D5A3]" />
          </div>
          <p className="text-sm font-semibold text-[#92400E] dark:text-[#E8D5A3] px-6 text-center">
            Photos unlock on mutual interest
          </p>
        </div>
      )}

      {typeof match.compatibility === 'number' ? (
        <div
          className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-semibold text-white shadow"
          style={{ background: 'rgba(196,160,82,0.95)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {match.compatibility}% match
        </div>
      ) : null}

      {online ? (
        <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#22C55E] text-white shadow">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          Active now
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

      <div className="absolute inset-x-0 bottom-0 p-5">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-white text-2xl font-bold leading-tight flex items-center gap-2 min-w-0">
              <span className="truncate">
                {match.name}{match.age ? `, ${match.age}` : ''}
              </span>
              {match.verified ? (
                <BadgeCheck className="w-5 h-5 flex-shrink-0 text-white fill-[#22C55E]" aria-label="Verified" />
              ) : null}
            </h3>
            {match.managedByCommunity ? (
              <p className="text-[11px] text-white/75 mt-0.5 truncate">Managed by {match.managedByCommunity}</p>
            ) : null}
            {match.location ? (
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 text-white/80 flex-shrink-0" />
                <span className="text-sm text-white/85 truncate">{match.location}</span>
              </div>
            ) : null}
            <CardChips match={match} />
          </div>
          <button
            type="button"
            onClick={onOpen}
            aria-label="View full profile"
            className="flex-shrink-0 w-11 h-11 rounded-full bg-white/20 backdrop-blur-sm text-white flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Bumble/Tinder-style swipe deck (compact / PWA only). Theme kept maroon + gold.
 * Swipe right = Send Interest, left = Pass, up = Shortlist. Buttons mirror it,
 * plus an Undo (rewind). Tapping the info button opens the full dossier — no
 * fields are dropped; the card is a summary into the complete profile.
 */
export function ProfileSwipeDeck({
  matches,
  resetKey,
  getOnlineStatus,
  onOpenProfile,
  onPass,
  onInterest,
  onShortlist,
  onUndo,
  onMatched,
  onSwitchToList,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [queue, setQueue] = useState(() => matches || []);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-14, 14]);
  const interestOpacity = useTransform(x, [40, 150], [0, 1]);
  const passOpacity = useTransform(x, [-150, -40], [1, 0]);
  const shortlistOpacity = useTransform(y, [-150, -40], [1, 0]);

  // Reset the deck when the underlying query changes (search / filters / tab).
  useEffect(() => {
    setQueue(matches || []);
    setIndex(0);
    setHistory([]);
    x.set(0);
    y.set(0);
  }, [resetKey]);

  // Append newly loaded profiles (pagination) without reordering the deck.
  useEffect(() => {
    if (!matches?.length) return;
    setQueue((prev) => {
      const ids = new Set(prev.map((m) => m.id));
      const additions = matches.filter((m) => !ids.has(m.id));
      return additions.length ? [...prev, ...additions] : prev;
    });
  }, [matches]);

  // Always render with the freshest interaction state.
  const byId = useMemo(() => {
    const map = new Map();
    for (const m of matches || []) map.set(m.id, m);
    return map;
  }, [matches]);

  const cardAt = useCallback(
    (i) => {
      const base = queue[i];
      if (!base) return null;
      const fresh = byId.get(base.id);
      return fresh ? { ...base, ...fresh } : base;
    },
    [queue, byId],
  );

  const current = cardAt(index);
  const next = cardAt(index + 1);
  const after = cardAt(index + 2);
  const remaining = Math.max(queue.length - index, 0);

  const runInteraction = useCallback(
    async (card, action) => {
      try {
        if (action === 'pass') {
          await onPass?.(card);
        } else if (action === 'shortlist') {
          await onShortlist?.(card);
        } else if (action === 'interest') {
          const result = await onInterest?.(card);
          if (result?.interestSent && result?.interestReceived) {
            onMatched?.(card);
          }
        }
      } catch {
        /* parent surfaces its own error toast */
      }
    },
    [onPass, onShortlist, onInterest, onMatched],
  );

  const settle = useCallback(() => {
    x.set(0);
    y.set(0);
    setBusy(false);
    setIndex((i) => i + 1);
  }, [x, y]);

  const doAction = useCallback(
    (action) => {
      if (busy || !current) return;
      setBusy(true);
      setHistory((h) => [...h, { card: current, action }]);
      runInteraction(current, action);

      const target =
        action === 'interest' ? { x: 640, y: 0 } : action === 'pass' ? { x: -640, y: 0 } : { x: 0, y: -760 };
      const opts = reducedMotion ? { duration: 0.01 } : { type: 'tween', duration: 0.32, ease: 'easeOut' };

      if (target.x !== 0) {
        animate(x, target.x, { ...opts, onComplete: settle });
        if (!reducedMotion) animate(y, (Math.random() - 0.5) * 60, opts);
      } else {
        animate(y, target.y, { ...opts, onComplete: settle });
      }
    },
    [busy, current, runInteraction, reducedMotion, x, y, settle],
  );

  const handleDragEnd = useCallback(
    (_e, info) => {
      if (busy) return;
      const { offset, velocity } = info;
      if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) return doAction('interest');
      if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) return doAction('pass');
      if (offset.y < -SWIPE_DISTANCE || velocity.y < -SWIPE_VELOCITY) return doAction('shortlist');
      animate(x, 0, { type: 'spring', stiffness: 340, damping: 28 });
      animate(y, 0, { type: 'spring', stiffness: 340, damping: 28 });
      return undefined;
    },
    [busy, doAction, x, y],
  );

  const handleUndo = useCallback(async () => {
    if (busy || !history.length || index === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setIndex((i) => Math.max(0, i - 1));
    x.set(0);
    y.set(0);
    try {
      await onUndo?.(last.card, last.action);
    } catch {
      /* ignore */
    }
  }, [busy, history, index, onUndo, x, y]);

  if (!current) {
    return (
      <div className="flex flex-col items-center justify-center text-center px-8 py-16">
        <div className="w-16 h-16 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center mb-4">
          <Heart className="w-8 h-8 text-[#6B1428] dark:text-[#E8D5A3]" />
        </div>
        <p className={`${textHeading} font-semibold text-lg mb-1`}>You’re all caught up</p>
        <p className={`${textBody} text-sm mb-5 max-w-xs`}>
          You’ve been through everyone here. Adjust your filters or review your list to find more.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          {history.length > 0 ? (
            <button
              type="button"
              onClick={handleUndo}
              className="min-h-[44px] px-5 rounded-xl border border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Bring back last
            </button>
          ) : null}
          {onSwitchToList ? (
            <button
              type="button"
              onClick={onSwitchToList}
              className="min-h-[44px] px-5 rounded-xl text-white font-semibold text-sm"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              View as list
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const online = current && getOnlineStatus
    ? getOnlineStatus(current.candidateUserId || current.createdByUserId || current.userId || null) === true
    : false;

  return (
    <div className="flex flex-col items-center w-full h-full select-none">
      <div className="relative w-full max-w-[400px] flex-1 min-h-0" style={{ perspective: 1000 }}>
        {/* Background cards for depth */}
        {after ? (
          <div className="absolute inset-x-3 top-3 bottom-3 rounded-[26px] bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] shadow-sm scale-[0.9] origin-top" />
        ) : null}
        {next ? (
          <div className="absolute inset-x-1.5 top-1.5 bottom-1.5 rounded-[26px] overflow-hidden bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] shadow-md scale-[0.95] origin-top">
            <DeckCardFace match={next} online={false} onOpen={() => {}} />
            <div className="absolute inset-0 bg-black/10" />
          </div>
        ) : null}

        {/* Active card — stable key so swiping swaps content without remount flicker */}
        <motion.div
          key="active-card"
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ x, y, rotate }}
          drag={!busy}
          dragElastic={0.6}
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          onDragEnd={handleDragEnd}
          whileTap={{ scale: 0.99 }}
        >
          <div className="absolute inset-0 rounded-[26px] shadow-[0_12px_40px_rgba(0,0,0,0.22)]">
            <DeckCardFace match={current} online={online} onOpen={() => onOpenProfile?.(current.id, current.name)} />

            {/* Drag stamps */}
            <motion.div
              style={{ opacity: interestOpacity }}
              className="absolute top-8 left-6 rotate-[-14deg] border-4 border-[#22C55E] text-[#22C55E] rounded-xl px-3 py-1 text-2xl font-extrabold tracking-wider bg-white/85"
            >
              INTEREST
            </motion.div>
            <motion.div
              style={{ opacity: passOpacity }}
              className="absolute top-8 right-6 rotate-[14deg] border-4 border-[#9CA3AF] text-[#6B7280] rounded-xl px-3 py-1 text-2xl font-extrabold tracking-wider bg-white/85"
            >
              PASS
            </motion.div>
            <motion.div
              style={{ opacity: shortlistOpacity }}
              className="absolute bottom-28 left-1/2 -translate-x-1/2 rotate-[-6deg] border-4 border-[#F59E0B] text-[#B45309] rounded-xl px-3 py-1 text-2xl font-extrabold tracking-wider bg-white/85"
            >
              SHORTLIST
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 py-4 flex-shrink-0">
        <button
          type="button"
          onClick={handleUndo}
          disabled={busy || !history.length}
          aria-label="Undo last"
          className={`w-12 h-12 rounded-full bg-white dark:bg-[#1c1f2e] border ${shellBorder} flex items-center justify-center shadow-sm transition-transform active:scale-90 disabled:opacity-40 text-[#C4A052]`}
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => doAction('pass')}
          disabled={busy}
          aria-label="Pass"
          className={`w-14 h-14 rounded-full bg-white dark:bg-[#1c1f2e] border ${shellBorder} flex items-center justify-center shadow-md transition-transform active:scale-90 disabled:opacity-50 text-[#6B7280]`}
        >
          <X className="w-7 h-7" />
        </button>
        <button
          type="button"
          onClick={() => doAction('interest')}
          disabled={busy}
          aria-label={current.interestSent ? 'Interest already sent' : 'Send interest'}
          className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg text-white transition-transform active:scale-90 disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          <Handshake className="w-7 h-7" />
        </button>
        <button
          type="button"
          onClick={() => doAction('shortlist')}
          disabled={busy}
          aria-label="Shortlist"
          className={`w-14 h-14 rounded-full bg-white dark:bg-[#1c1f2e] border ${shellBorder} flex items-center justify-center shadow-md transition-transform active:scale-90 disabled:opacity-50 text-[#F59E0B]`}
        >
          <Star className={`w-6 h-6 ${current.shortlisted ? 'fill-[#F59E0B]' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => onOpenProfile?.(current.id, current.name)}
          aria-label="View full profile"
          className={`w-12 h-12 rounded-full bg-white dark:bg-[#1c1f2e] border ${shellBorder} flex items-center justify-center shadow-sm transition-transform active:scale-90 text-[#6B1428] dark:text-[#E8D5A3]`}
        >
          <Info className="w-5 h-5" />
        </button>
      </div>

      <p className={`${textBody} text-xs text-center pb-1`}>
        Swipe right to send interest · left to pass · up to shortlist · {remaining} left
      </p>
    </div>
  );
}
