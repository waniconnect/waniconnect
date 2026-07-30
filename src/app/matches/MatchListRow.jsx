import {
  Ban,
  BookmarkPlus,
  Check,
  Handshake,
  MessageCircle,
  X,
} from 'lucide-react';
import { InterestArmPill } from '../components/InterestArmPill';
import { INTEREST_ARM_MS } from '../profile/profileViewModel';
import { MatchProfileIdentity, MatchProfilePhoto } from './matchProfileDisplay';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const surface = 'bg-white dark:bg-[#1c1f2e]';

const actionCircle =
  'h-12 w-12 shrink-0 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_4px_16px_rgba(0,0,0,0.10)] inline-flex items-center justify-center disabled:opacity-50 active:scale-[0.98] transition-transform';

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
  const profileId = person?.profileId;
  const armed = interestArm?.profileId === profileId;
  const armAction = armed ? interestArm.action : null;
  const armKey = interestArm?.armKey || 0;

  const denyArming = armed && armAction === 'deny';
  const acceptArming = armed && armAction === 'accept';
  const interestArming = armed && (armAction === 'send' || armAction === 'revoke');
  const unmatchArming = armed && armAction === 'unmatch';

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
      aria-label="Hide profile"
      className={`${actionCircle} text-[#6B7280] dark:text-[#9CA3AF]`}
    >
      <X className="w-5 h-5" strokeWidth={2} />
    </button>
  );

  const renderShortlistButton = () => (
    <button
      type="button"
      disabled={busy || armed}
      onClick={onToggleShortlist}
      aria-label={shortlisted ? 'Remove shortlist' : 'Shortlist'}
      className={`${actionCircle} ${
        shortlisted
          ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B15]'
          : 'text-[#F59E0B]'
      }`}
    >
      <BookmarkPlus className="w-5 h-5" strokeWidth={2} />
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
            ? (armAction === 'revoke' ? 'Revoking interest… tap to cancel' : 'Sending interest… tap to cancel')
            : sent
              ? 'Revoke interest'
              : 'Send interest'
        }
        className={
          sent
            ? 'min-w-0 px-4 text-[15px] border border-[#22C55E]/35 bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
            : 'min-w-0 px-4 text-[15px] text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)]'
        }
        style={sent ? undefined : { background: PRIMARY_BTN }}
      >
        <Handshake className="w-5 h-5" strokeWidth={2} />
        {busy ? 'Updating…' : sent ? 'Revoke' : 'Send interest'}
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
            ariaLabel={denyArming ? 'Denying interest… tap to cancel' : 'Deny interest'}
            className="min-w-0 px-4 text-[15px] bg-white dark:bg-[#1c1f2e] border border-[#FECACA] dark:border-[#7f1d1d]/60 text-[#B91C1C]"
          >
            <Ban className="w-5 h-5" strokeWidth={2} />
            Deny
          </InterestArmPill>
          <InterestArmPill
            onClick={handleAcceptClick}
            disabled={busy}
            arming={acceptArming}
            armKey={armKey}
            armDurationMs={INTEREST_ARM_MS}
            grow
            ariaLabel={acceptArming ? 'Accepting interest… tap to cancel' : 'Accept interest'}
            className="min-w-0 px-4 text-[15px] bg-[#22C55E] text-white shadow-[0_8px_22px_rgba(34,197,94,0.28)]"
          >
            <Check className="w-5 h-5" strokeWidth={2.5} />
            {busy ? 'Updating…' : 'Accept'}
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
          ariaLabel={interestArming ? 'Revoking interest… tap to cancel' : 'Revoke interest'}
          className={`min-w-0 px-4 text-[15px] border ${shellBorder} ${textHeading} bg-white dark:bg-[#1c1f2e]`}
        >
          <Handshake className="w-5 h-5" strokeWidth={2} />
          Revoke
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
            Chat
          </button>
          <InterestArmPill
            onClick={handleUnmatchClick}
            disabled={busy}
            arming={unmatchArming}
            armKey={armKey}
            armDurationMs={INTEREST_ARM_MS}
            grow={false}
            ariaLabel={unmatchArming ? 'Removing match… tap to cancel' : 'Unmatch'}
            className={`min-w-[5.75rem] px-3.5 text-[15px] border ${shellBorder} ${textHeading} bg-white dark:bg-[#1c1f2e]`}
          >
            Unmatch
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
        />
      </button>
      <div className="flex items-center gap-2.5">
        {onHide ? renderLeadingActions() : null}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {renderModeActions()}
        </div>
      </div>
    </div>
  );
}
