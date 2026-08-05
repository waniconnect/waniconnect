import { BadgeCheck, Briefcase, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { InterestSenderBadge } from './InterestSenderBadge';

const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';

export const MATCH_LIST_PHOTO_CLASS = 'w-[5.5rem] h-[6.75rem] sm:w-[6rem] sm:h-[7.25rem]';

function cityFromLocation(location) {
  const value = String(location || '').trim();
  if (!value) return '';
  return value.split(',')[0].trim() || value;
}

export function MatchProfilePhoto({
  photo,
  name,
  showPhoto = true,
  className = MATCH_LIST_PHOTO_CLASS,
  roundedClass = 'rounded-2xl',
}) {
  return (
    <span
      className={`relative ${className} ${roundedClass} overflow-hidden shrink-0 ${innerWell} border border-[#E8DDD4]/80 dark:border-border shadow-[0_6px_20px_rgba(74,13,28,0.08)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.25)]`}
    >
      {showPhoto && photo ? (
        <ImageWithFallback src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <NoPhotoPlaceholder
          className="absolute inset-0 w-full h-full"
          showLabel={false}
          rounded
          iconClassName="w-8 h-8"
        />
      )}
    </span>
  );
}

export function MatchProfileIdentity({
  person,
  subtitle = '',
  contextTime = '',
  showOccupation = true,
  online = null,
  interestSentBy = null,
}) {
  const { t } = useTranslation();
  const displayName = String(person?.name || person?.fullName || t('matches.identity.unnamed')).trim()
    || t('matches.identity.unnamed');
  const age = person?.age != null ? person.age : null;
  const city = cityFromLocation(person?.location);
  const occupation = String(person?.occupation || '').trim();
  const companyName = String(person?.companyName || '').trim();
  const workLine = [occupation, companyName].filter(Boolean).join(' · ');
  const showPresence = Boolean(person?.showLastSeen);
  const visibleOnline = showPresence && online === true;
  let presenceText = '';
  if (showPresence) {
    if (visibleOnline) {
      presenceText = t('matches.identity.activeNow');
    } else if (person?.lastSeenAt) {
      const date = new Date(person.lastSeenAt);
      if (!Number.isNaN(date.getTime())) {
        const mins = Math.floor((Date.now() - date.getTime()) / 60000);
        if (mins < 1) presenceText = t('matches.time.justNow');
        else if (mins < 60) presenceText = t('matches.time.minutesAgo', { count: mins });
        else {
          const hours = Math.floor(mins / 60);
          if (hours < 24) presenceText = t('matches.time.hoursAgo', { count: hours });
          else {
            const days = Math.floor(hours / 24);
            if (days < 7) presenceText = t('matches.time.daysAgo', { count: days });
            else presenceText = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          }
        }
      }
    }
  }
  const senderKind = interestSentBy || person?.interestSentBy || person?.interestReceivedFrom || null;

  return (
    <div className="min-w-0 flex-1 self-start">
      <div className="flex items-center gap-2 min-w-0">
        <h3
          className={`text-[1.125rem] sm:text-[1.25rem] font-semibold leading-tight tracking-tight truncate ${textHeading}`}
        >
          {displayName}
          {age != null ? (
            <>
              {', '}
              <span className="tabular-nums">{age}</span>
            </>
          ) : null}
        </h3>
        {person?.verified ? (
          <span className="shrink-0" aria-label={t('matches.identity.verified')}>
            <BadgeCheck
              className="w-6 h-6 sm:w-7 sm:h-7 text-white fill-[#22C55E]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
        ) : null}
      </div>

      {senderKind ? (
        <div className="mt-1.5">
          <InterestSenderBadge kind={senderKind} />
        </div>
      ) : null}

      {subtitle || contextTime ? (
        <p className={`text-[15px] sm:text-base font-medium mt-1 leading-snug ${textBody}`}>
          {subtitle}
          {subtitle && contextTime ? (
            <span className={`font-normal ${textMuted}`}>{` · ${contextTime}`}</span>
          ) : (
            contextTime
          )}
        </p>
      ) : null}

      {showOccupation && workLine ? (
        <p className={`text-sm sm:text-[15px] mt-1 leading-snug flex items-center gap-1.5 min-w-0 ${textBody}`}>
          <Briefcase className="w-4 h-4 shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
          <span className="truncate">{workLine}</span>
        </p>
      ) : null}

      {city ? (
        <p className={`text-sm sm:text-[15px] mt-1 leading-snug flex items-center gap-1.5 min-w-0 ${textBody}`}>
          <MapPin className="w-4 h-4 shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
          <span className="truncate">{city}</span>
        </p>
      ) : null}

      {showPresence && presenceText ? (
        <p
          className={`text-sm sm:text-[15px] mt-1 leading-snug flex items-center gap-1.5 min-w-0 ${textMuted}`}
          aria-label={visibleOnline ? t('matches.identity.activeNow') : t('matches.identity.lastActive', { value: presenceText })}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${visibleOnline ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'}`}
            aria-hidden="true"
          />
          <span>{presenceText}</span>
        </p>
      ) : null}
    </div>
  );
}
