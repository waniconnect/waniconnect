import {
  Ban,
  Bookmark,
  BookmarkPlus,
  Check,
  Handshake,
  MessageCircle,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InterestArmPill } from '../components/InterestArmPill';
import { INTEREST_ARM_MS } from '../profile/profileViewModel';
import { MatchProfileIdentity, MatchProfilePhoto } from './matchProfileDisplay';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const surface = 'bg-card';

const actionCircle =
  'h-12 w-12 shrink-0 rounded-full bg-card border border-[#E8DDD4] dark:border-border shadow-[0_4px_16px_rgba(0,0,0,0.10)] inline-flex items-center justify-center disabled:opacity-50 active:scale-95 transition-transform';

/**
 * Unified Matches list row — portrait photo, name + age + verification, tab actions below.
 */
export function MatchListRow({
  person,
  subtitle = '',
  contextTime = '',
  showPhoto = true,
  busy = false,
  mode,
  interestSent = false,
  shortlisted = false,
  interestArm = null,
  online = null,
  onOpen,
  onArmDeny,
  onArmAccept,
  onArmInterest,
  onArmUnmatch,
  onToggleShortlist,
  onHide,
  onChat,
  onClearArm,
}) {
  const { t } = useTranslation();
  const profileId = person?.profileId;
  const armed = interestArm?.profileId === profileId;
  const armAction = armed ? interestArm.action : null;
  const armKey = interestArm?.armKey || 0;
  const [shortlistPop, setShortlistPop] = useState(false);
  const wasShortlistedRef = useRef(shortlisted);

  useEffect(() => {
    const becameShortlisted = shortlisted && !wasShortlistedRef.current;
    wasShortlistedRef.current = shortlisted;
    if (!becameShortlisted) return undefined;
    setShortlistPop(true);
    const timer = window.setTimeout(() => setShortlistPop(false), 280);
    return () => window.clearTimeout(timer);
  }, [shortlisted]);

  const denyArming = armed && armAction === 'deny';
  const acceptArming = armed && armAction === 'accept';
  const interestArming = armed && (armAction === 'send' || armAction === 'revoke');
  const unmatchArming = armed && armAction === 'unmatch';

  const armHint = !armed
    ? null
    : armAction === 'deny'
      ? t('matches.row.denyingHint')
      : armAction === 'accept'
        ? t('matches.row.acceptingHint')
        : armAction === 'revoke'
          ? t('matches.row.revokingHint')
          : armAction === 'unmatch'
            ? t('matches.row.unmatchingHint')
            : t('matches.row.sendingHint');

  const handleInterestClick = () => {
    if (busy) return;
    if (armed) {
      onClearArm?.();
      return;
    }
    onArmInterest?.();
  };

  const handleDenyClick = () => {
    if (busy) return;
    if (denyArming) {
      onClearArm?.();
      return;
    }
    if (armed) onClearArm?.();
    onArmDeny?.();
  };

  const handleAcceptClick = () => {
    if (busy) return;
    if (acceptArming) {
      onClearArm?.();
      return;
    }
    if (armed) onClearArm?.();
    onArmAccept?.();
  };

  const handleUnmatchClick = () => {
    if (busy) return;
    if (unmatchArming) {
      onClearArm?.();
      return;
    }
    if (armed) onClearArm?.();
    onArmUnmatch?.();
  };

  const renderHideButton = () => (
    <button
      type="button"
      disabled={busy || armed}
      onClick={onHide}
      aria-label={t('matches.row.hideProfile')}
      className={`${actionCircle} text-muted-foreground`}
    >
      <X className="w-5 h-5" strokeWidth={2} />
    </button>
  );

  const renderShortlistButton = () => (
    <button
      type="button"
      disabled={busy || armed}
      onClick={onToggleShortlist}
      aria-label={shortlisted ? t('matches.row.removeShortlist') : t('matches.row.shortlist')}
      aria-pressed={shortlisted}
      className={`${actionCircle} ${
        shortlisted
          ? 'border-[#F59E0B]/45 text-[#F59E0B] bg-[#F59E0B15]'
          : 'text-[#F59E0B]'
      }`}
    >
      <span
        className={`inline-flex transition-transform duration-200 ${
          shortlistPop ? 'scale-125' : 'scale-100'
        }`}
      >
        {shortlisted ? (
          <Bookmark className="w-5 h-5 fill-current" strokeWidth={2} aria-hidden="true" />
        ) : (
          <BookmarkPlus className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        )}
      </span>
    </button>
  );

  const renderLeadingActions = () => (
    <div className="flex items-center gap-2.5 shrink-0">
      {renderHideButton()}
      {renderShortlistButton()}
    </div>
  );

  const renderInterestPill = () => {
    const sent = interestSent;
    return (
      <InterestArmPill
        onClick={handleInterestClick}
        disabled={busy}
        arming={interestArming}
        armKey={armKey}
        armDurationMs={INTEREST_ARM_MS}
        grow
        ariaLabel={
          interestArming
            ? (armAction === 'revoke' ? t('matches.row.revokingArm') : t('matches.row.sendingArm'))
            : sent
              ? t('matches.row.revokeInterest')
              : t('matches.row.sendInterest')
        }
        className={
          sent
            ? 'min-w-0 px-4 text-[15px] border border-[#22C55E]/35 bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
            : 'min-w-0 px-4 text-[15px] text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)]'
        }
        style={sent ? undefined : { background: PRIMARY_BTN }}
      >
        <Handshake className="w-5 h-5" strokeWidth={2} />
        {busy ? t('matches.row.updating') : sent ? t('matches.row.revoke') : t('matches.row.sendInterest')}
      </InterestArmPill>
    );
  };

  const renderModeActions = () => {
    if (mode === 'pending-incoming') {
      return (
        <>
          <InterestArmPill
            onClick={handleDenyClick}
            disabled={busy}
            arming={denyArming}
            armKey={armKey}
            armDurationMs={INTEREST_ARM_MS}
            grow
            ariaLabel={denyArming ? t('matches.row.denyingArm') : t('matches.row.denyInterest')}
            className="min-w-0 px-4 text-[15px] bg-card border border-[#FECACA] dark:border-[#7f1d1d]/60 text-[#B91C1C]"
          >
            <Ban className="w-5 h-5" strokeWidth={2} />
            {t('matches.row.deny')}
          </InterestArmPill>
          <InterestArmPill
            onClick={handleAcceptClick}
            disabled={busy}
            arming={acceptArming}
            armKey={armKey}
            armDurationMs={INTEREST_ARM_MS}
            grow
            ariaLabel={acceptArming ? t('matches.row.acceptingArm') : t('matches.row.acceptInterest')}
            className="min-w-0 px-4 text-[15px] bg-[#22C55E] text-white shadow-[0_8px_22px_rgba(34,197,94,0.28)]"
          >
            <Check className="w-5 h-5" strokeWidth={2.5} />
            {busy ? t('matches.row.updating') : t('matches.row.accept')}
          </InterestArmPill>
        </>
      );
    }

    if (mode === 'pending-sent') {
      return (
        <InterestArmPill
          onClick={handleInterestClick}
          disabled={busy}
          arming={interestArming && armAction === 'revoke'}
          armKey={armKey}
          armDurationMs={INTEREST_ARM_MS}
          grow
          ariaLabel={interestArming ? t('matches.row.revokingArm') : t('matches.row.revokeInterest')}
          className={`min-w-0 px-4 text-[15px] border ${shellBorder} ${textHeading} bg-card`}
        >
          <Handshake className="w-5 h-5" strokeWidth={2} />
          {t('matches.row.revoke')}
        </InterestArmPill>
      );
    }

    if (mode === 'mutual') {
      return (
        <>
          <button
            type="button"
            onClick={onChat}
            className="flex-1 min-w-0 min-h-12 rounded-full text-[15px] font-semibold text-white inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            style={{ background: PRIMARY_BTN }}
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            {t('matches.row.chat')}
          </button>
          <InterestArmPill
            onClick={handleUnmatchClick}
            disabled={busy}
            arming={unmatchArming}
            armKey={armKey}
            armDurationMs={INTEREST_ARM_MS}
            grow={false}
            ariaLabel={unmatchArming ? t('matches.row.unmatchingArm') : t('matches.row.unmatch')}
            className={`min-w-[5.75rem] px-3.5 text-[15px] border ${shellBorder} ${textHeading} bg-card`}
          >
            {t('matches.row.unmatch')}
          </InterestArmPill>
        </>
      );
    }

    if (mode === 'viewer' || mode === 'shortlisted') {
      return renderInterestPill();
    }

    return null;
  };

  return (
    <div className={`rounded-2xl border ${shellBorder} ${surface} p-4 space-y-3`}>
      <button
        type="button"
        className="w-full flex items-start gap-4 text-left"
        onClick={onOpen}
      >
        <MatchProfilePhoto
          photo={person.photo || person.photoUrl}
          name={person.name}
          showPhoto={showPhoto}
        />
        <MatchProfileIdentity
          person={person}
          subtitle={subtitle}
          contextTime={contextTime}
          online={online}
          interestSentBy={mode === 'pending-incoming' ? (person?.interestSentBy || null) : null}
        />
      </button>
      {armHint ? (
        <p
          className="text-[12px] font-medium text-[#6B1428] dark:text-[#E8D5A3] leading-snug"
          role="status"
          aria-live="polite"
        >
          {armHint}
        </p>
      ) : null}
      <div className="flex items-center gap-2.5">
        {onHide ? renderLeadingActions() : null}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {renderModeActions()}
        </div>
      </div>
    </div>
  );
}
