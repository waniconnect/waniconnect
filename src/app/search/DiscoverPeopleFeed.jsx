import {
  BadgeCheck,
  Briefcase,
  Handshake,
  MapPin,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { canShowProfilePhotos } from '../profile/profileViewModel';

/**
 * Bumble-style Discover feed card — photo-first, minimal chips.
 * Full biodata lives on ProfileViewScreen after tap.
 */
export function DiscoverFeedCard({
  match,
  online = false,
  onOpen,
  onPass,
  onInterest,
  onShortlist,
  busy = false,
}) {
  const canShowPhoto = canShowProfilePhotos({
    photoVisibility: match.photoVisibility,
    liked: match.liked,
    shortlisted: match.shortlisted,
    interestSent: match.interestSent,
  });

  const fit = typeof match.compatibility === 'number' ? Math.round(match.compatibility) : null;
  const firstName = String(match.name || '').split(' ')[0] || 'Profile';

  return (
    <article
      className="relative w-full rounded-[28px] overflow-hidden bg-[#1c1f2e] shadow-[0_8px_28px_rgba(74,13,28,0.12)] border border-[#E8DDD4] dark:border-[#2d3148]"
      data-discover-card={match.id}
    >
      <button
        type="button"
        onClick={() => onOpen?.(match)}
        className="relative block w-full text-left aspect-[3/4] max-h-[min(72vh,560px)]"
        aria-label={`Open ${match.name}`}
      >
        {canShowPhoto ? (
          match.photo ? (
            <ImageWithFallback src={match.photo} alt={match.name} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" />
          )
        ) : (
          <div className="absolute inset-0 bg-[#FEF3C7] dark:bg-[#3d3420] flex flex-col items-center justify-center px-6">
            <Sparkles className="w-8 h-8 text-[#92400E] dark:text-[#E8D5A3] mb-2" />
            <p className="text-sm font-semibold text-[#92400E] dark:text-[#E8D5A3] text-center">
              Photos unlock on mutual interest
            </p>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

        {fit != null ? (
          <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#C4A052] text-white text-sm font-bold px-3 py-1.5 tabular-nums shadow-sm">
            {fit}%
          </span>
        ) : null}

        {online ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/45 text-white text-xs font-medium px-2.5 py-1 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
            Active
          </span>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[1.35rem] font-bold leading-tight truncate">
              {match.name}{match.age != null ? `, ${match.age}` : ''}
            </h3>
            {match.verified ? (
              <BadgeCheck className="w-6 h-6 flex-shrink-0 text-white fill-[#22C55E]" aria-label="Verified" />
            ) : null}
          </div>
          {match.location ? (
            <p className="mt-1 text-sm text-white/90 flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{match.location}</span>
            </p>
          ) : null}
          {match.occupation ? (
            <p className="mt-0.5 text-sm text-white/85 flex items-center gap-1.5 min-w-0">
              <Briefcase className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{match.occupation}</span>
            </p>
          ) : null}
        </div>
      </button>

      <div className="flex items-center justify-center gap-4 px-4 py-3 bg-[#FDF8F3] dark:bg-[#1c1f2e] border-t border-[#E8DDD4] dark:border-[#2d3148]">
        <button
          type="button"
          disabled={busy}
          onClick={() => onPass?.(match)}
          aria-label={`Pass on ${firstName}`}
          className="w-12 h-12 rounded-full bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#3d4460] flex items-center justify-center text-[#1A1A1A] dark:text-[#e8e9f3] active:scale-95 transition-transform disabled:opacity-50"
        >
          <X className="w-5 h-5" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          disabled={busy || match.interestSent}
          onClick={() => onInterest?.(match)}
          aria-label={match.interestSent ? `Interest already sent to ${firstName}` : `Send interest to ${firstName}`}
          className="min-w-[9.5rem] h-12 px-5 rounded-full text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
        >
          <Handshake className="w-4 h-4" />
          {match.interestSent ? 'Interest sent' : 'Send interest'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onShortlist?.(match)}
          aria-label={match.shortlisted ? `Remove ${firstName} from shortlist` : `Shortlist ${firstName}`}
          className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50 ${
            match.shortlisted
              ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]'
              : 'bg-white dark:bg-[#252a3f] border-[#E5E7EB] dark:border-[#3d4460] text-[#1A1A1A] dark:text-[#e8e9f3]'
          }`}
        >
          <Star className={`w-5 h-5 ${match.shortlisted ? 'fill-current' : ''}`} />
        </button>
      </div>
    </article>
  );
}

export function DiscoverPeopleFeed({
  matches = [],
  presenceMap = {},
  onOpen,
  onPass,
  onInterest,
  onShortlist,
  onFocusBrowse,
  busyId = null,
}) {
  if (!matches.length) return null;

  return (
    <div className="flex flex-col gap-5 pb-4" data-discover-feed="people">
      {onFocusBrowse ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8]">People for you</p>
          <button
            type="button"
            onClick={onFocusBrowse}
            className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] min-h-[40px] px-3 rounded-full border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] active:scale-[0.98]"
          >
            Focus browse
          </button>
        </div>
      ) : null}

      {matches.map((match) => (
        <DiscoverFeedCard
          key={match.id}
          match={match}
          online={Boolean(presenceMap[match.id])}
          onOpen={onOpen}
          onPass={onPass}
          onInterest={onInterest}
          onShortlist={onShortlist}
          busy={busyId === match.id}
        />
      ))}
    </div>
  );
}
