import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookmarkPlus, ChevronLeft, EllipsisVertical, Eye, Handshake, MessageCircle, Share2, Check, Settings, UserPen, X } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { PROFILE_PWA_DOCK_BOTTOM } from './profilePwaChrome';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

function initialsFromName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function FabCircleButton({ children, onClick, disabled = false, ariaLabel, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`w-14 h-14 rounded-full bg-[#FDF8F3]/95 dark:bg-[#1c1f2e]/95 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_8px_24px_rgba(0,0,0,0.12)] inline-flex items-center justify-center active:scale-90 transition-transform flex-shrink-0 disabled:opacity-50 disabled:active:scale-100 ${className}`}
    >
      {children}
    </button>
  );
}

function InterestSendButton({
  children,
  onClick,
  disabled,
  pulseKey = 0,
  className = '',
  style,
  ariaLabel,
}) {
  const [ringKey, setRingKey] = useState(0);

  useEffect(() => {
    if (!pulseKey) return;
    setRingKey(pulseKey);
  }, [pulseKey]);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`relative flex-1 min-w-0 flex items-center justify-center gap-2 font-semibold text-[15px] disabled:opacity-60 active:bg-[#FDF8F3] dark:active:bg-[#252a3f] overflow-visible ${className}`}
      style={style}
    >
      {ringKey > 0 ? (
        <motion.span
          key={`interest-ring-${ringKey}`}
          className="absolute inset-0 rounded-full border-2 border-[#E8D5A3] pointer-events-none"
          initial={{ scale: 1, opacity: 0.95 }}
          animate={{ scale: 1.12, opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          aria-hidden="true"
        />
      ) : null}
      {ringKey > 0 ? (
        <motion.span
          key={`interest-ring-inner-${ringKey}`}
          className="absolute inset-0 rounded-full border-2 border-white/90 pointer-events-none"
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 1.06, opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
}

/**
 * Phase 1 — PWA sticky mini-header (Tal scrolled chrome).
 */
export function ProfilePwaStickyHeader({
  fullName,
  subtitle,
  avatarUrl = null,
  verified = false,
  compatibilityPercent = null,
  isOwnProfile = false,
  visible = true,
  onBack,
  onEdit,
  onSettings = null,
  onShare,
  onShortlist,
  onMessage = null,
  showMessage = false,
  shortlisted = false,
  shareDisabled = false,
  shortlistDisabled = false,
  goBackLabel = 'Go back',
  editLabel = 'Edit',
  settingsLabel = 'Settings',
}) {
  const initials = initialsFromName(fullName);

  return (
    <header
      data-profile-story-shell="sticky-header"
      aria-hidden={!visible}
      className={`fixed top-0 inset-x-0 z-40 border-b border-[#E8DDD4]/80 dark:border-[#2d3148] px-3 min-h-[60px] box-border flex items-center justify-between shrink-0 pt-[env(safe-area-inset-top)] bg-[#FDF8F3]/95 dark:bg-[#1c1f2e]/95 backdrop-blur-md transition-all duration-200 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-full pointer-events-none'
      }`}
    >
      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F7EFE6] dark:hover:bg-[#252a3f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
          aria-label={goBackLabel}
          tabIndex={visible ? 0 : -1}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="min-w-0 flex items-center gap-2.5">
          {avatarUrl ? (
            <span className="w-10 h-10 rounded-full flex-shrink-0 overflow-hidden border border-[#E8DDD4] dark:border-[#2d3148]">
              <ImageWithFallback src={avatarUrl} alt="" className="w-full h-full object-cover" />
            </span>
          ) : (
            <span
              className="w-10 h-10 rounded-full flex-shrink-0 inline-flex items-center justify-center text-sm font-semibold text-[#6B1428] bg-[#F7EFE6] dark:bg-[#252a3f] dark:text-[#E8D5A3]"
              aria-hidden="true"
            >
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] truncate leading-tight flex items-center gap-1.5">
              <span className="truncate">{fullName}</span>
              {verified ? (
                <Check className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0" strokeWidth={2.5} aria-label="Verified" />
              ) : null}
              {typeof compatibilityPercent === 'number' ? (
                <span className="flex-shrink-0 text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md bg-[#C4A052]/15 text-[#7A5C20] dark:text-[#E8D5A3]">
                  {Math.round(compatibilityPercent)}%
                </span>
              ) : null}
            </p>
            {subtitle ? (
              <p className="text-[12px] font-normal text-[#6B7280] dark:text-[#9CA3AF] truncate leading-tight mt-0.5">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0 pl-2">
        {isOwnProfile ? (
          <>
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                tabIndex={visible ? 0 : -1}
                aria-label={editLabel}
                className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                <UserPen className="w-5 h-5" />
              </button>
            ) : null}
            {onSettings ? (
              <button
                type="button"
                onClick={onSettings}
                tabIndex={visible ? 0 : -1}
                aria-label={settingsLabel}
                className="min-h-[44px] min-w-[44px] rounded-full border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] text-[#374151] dark:text-[#9CA3AF] inline-flex items-center justify-center"
              >
                <Settings className="w-5 h-5" />
              </button>
            ) : null}
          </>
        ) : (
          <>
            {showMessage && onMessage ? (
              <button
                type="button"
                onClick={onMessage}
                tabIndex={visible ? 0 : -1}
                aria-label="Send message"
                className="min-h-[44px] min-w-[44px] rounded-full border border-[#6B1428]/30 dark:border-[#E8D5A350] bg-[#6B142812] text-[#6B1428] dark:text-[#E8D5A3] inline-flex items-center justify-center"
              >
                <MessageCircle className="w-5 h-5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onShortlist}
              disabled={shortlistDisabled}
              tabIndex={visible ? 0 : -1}
              aria-label={shortlisted ? 'Shortlisted' : 'Shortlist'}
              className={`min-h-[44px] min-w-[44px] rounded-full border inline-flex items-center justify-center transition-colors disabled:opacity-50 ${
                shortlisted
                  ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B12]'
                  : 'border-[#E8DDD4] dark:border-[#2d3148] text-[#374151] dark:text-[#9CA3AF] bg-[#FDF8F3] dark:bg-[#252a3f]'
              }`}
            >
              <BookmarkPlus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onShare}
              disabled={shareDisabled}
              tabIndex={visible ? 0 : -1}
              aria-label="Share profile"
              className="min-h-[44px] min-w-[44px] rounded-full border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] text-[#374151] dark:text-[#9CA3AF] inline-flex items-center justify-center disabled:opacity-50"
            >
              <Share2 className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}

/**
 * PWA floating action bar — Tal/Bumble-style floating pill above tab nav.
 */
export function ProfilePwaFabBar({
  interestArm,
  clearInterestArm,
  confirmArmedInterest,
  interactionLoading,
  armCancel,
  armConfirmSend,
  armConfirmRevoke,
  armSending,
  armRemoving,
  onHideProfile,
  onUnhideProfile,
  hideProfileDisabled = false,
  showMessage = true,
  onMessage,
  messageDisabled = false,
  interestReceived = false,
  interestSent = false,
  interestAccepted = false,
  interestDenied = false,
  denied = false,
  onAcceptInterest,
  onToggleInterest,
  blocked = false,
  profileHidden = false,
  barHidden = false,
  interestPulseKey = 0,
  onOpenMore,
  moreLabel = 'More options',
}) {
  const showMessageAction = showMessage && !messageDisabled;

  return (
    <div
      className={`lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none transition-[transform,opacity] duration-300 ease-out ${
        barHidden ? 'translate-y-[calc(100%+1.25rem)] opacity-0' : 'translate-y-0 opacity-100'
      }`}
      style={{ bottom: PROFILE_PWA_DOCK_BOTTOM }}
      data-profile-story-shell="fab-bar"
      aria-hidden={barHidden}
    >
      <div className="pointer-events-auto mx-auto max-w-md">
        <div className="flex items-center gap-2.5 h-[3.75rem]">
          <FabCircleButton
            onClick={() => (profileHidden ? onUnhideProfile?.() : onHideProfile?.())}
            disabled={hideProfileDisabled}
            ariaLabel={profileHidden ? 'Unhide profile' : 'Hide profile'}
            className={profileHidden ? 'text-[#374151] dark:text-[#9CA3AF]' : 'text-[#1A1A1A] dark:text-[#e8e9f3]'}
          >
            {profileHidden ? (
              <Eye className="w-6 h-6" />
            ) : (
              <X className="w-7 h-7" strokeWidth={2.75} />
            )}
          </FabCircleButton>

          <div className="flex-1 h-14 min-w-0 rounded-full bg-[#FDF8F3]/95 dark:bg-[#1c1f2e]/95 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-md flex items-stretch overflow-hidden">
            {interestArm ? (
              <>
                <button
                  type="button"
                  onClick={clearInterestArm}
                  disabled={interactionLoading}
                  className="flex-1 min-w-0 px-3 text-sm font-semibold text-[#4B5563] dark:text-[#9CA3AF] disabled:opacity-60 active:bg-[#FDF8F3] dark:active:bg-[#252a3f]"
                >
                  {armCancel}
                </button>
                <span className="w-px self-stretch bg-[#E8DDD4] dark:bg-[#2d3148] my-3" aria-hidden="true" />
                <button
                  type="button"
                  onClick={confirmArmedInterest}
                  disabled={interactionLoading}
                  className="flex-[1.35] min-w-0 px-3 text-sm font-semibold text-white disabled:opacity-60"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  {interactionLoading
                    ? (interestArm.nextActive ? armSending : armRemoving)
                    : interestArm.nextActive
                      ? armConfirmSend
                      : armConfirmRevoke}
                </button>
              </>
            ) : interestReceived && !interestSent && !denied ? (
              <button
                type="button"
                onClick={onAcceptInterest}
                disabled={interactionLoading || blocked || profileHidden}
                className="flex-1 flex items-center justify-center gap-2 text-[#166534] font-semibold text-[15px] disabled:opacity-60 active:bg-[#F0FDF4]"
                aria-label="Accept interest"
              >
                <Check className="w-5 h-5" />
                Accept interest
              </button>
            ) : showMessageAction ? (
              <button
                type="button"
                onClick={onMessage}
                className="flex-1 flex items-center justify-center gap-2 font-semibold text-[15px] text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
                aria-label="Send message"
              >
                <MessageCircle className="w-5 h-5 flex-shrink-0" />
                Message
              </button>
            ) : (
              <InterestSendButton
                onClick={onToggleInterest}
                disabled={interactionLoading || blocked || profileHidden || interestDenied}
                pulseKey={interestPulseKey}
                className={interestSent ? 'text-[#166534]' : 'text-white'}
                style={interestSent ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                ariaLabel={interestSent ? (interestAccepted ? 'Matched' : 'Interest sent') : 'Send interest'}
              >
                <Handshake className="w-5 h-5 flex-shrink-0" />
                <span className="truncate">
                  {interestSent ? (interestAccepted ? 'Matched' : 'Interest sent') : 'Send interest'}
                </span>
              </InterestSendButton>
            )}
          </div>

          <FabCircleButton
            onClick={onOpenMore}
            ariaLabel={moreLabel}
            className="text-[#374151] dark:text-[#9CA3AF]"
          >
            <EllipsisVertical className="w-5 h-5" />
          </FabCircleButton>
        </div>
      </div>
    </div>
  );
}
