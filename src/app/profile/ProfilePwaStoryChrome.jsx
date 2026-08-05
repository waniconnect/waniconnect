import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { BookmarkPlus, Bookmark, ChevronLeft, EllipsisVertical, Eye, Handshake, MessageCircle, BadgeCheck, Check, Settings, UserPen, AlertTriangle, Ban, X } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { PROFILE_PWA_DOCK_BOTTOM } from './profilePwaChrome';
import { INTEREST_ARM_MS } from './profileViewModel';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

/** FAB Interest / Message / Unhide face size. */
const FAB_ACTION_PX = 64;
const FAB_RING_PX = 76;
const FAB_ACTION_SIZE = 'w-[64px] h-[64px]';
const FAB_ACTION_ICON = 'w-8 h-8';

function initialsFromName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function FabCircleButton({ children, onClick, disabled = false, ariaLabel, className = '', style, sizeClass = FAB_ACTION_SIZE }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={style}
      className={`${sizeClass} rounded-full bg-[#FDF8F3]/95 dark:bg-[#121212]/95 border border-[#E8DDD4] dark:border-[#3F3F3F] shadow-[0_8px_24px_rgba(0,0,0,0.12)] inline-flex items-center justify-center active:scale-95 transition-transform flex-shrink-0 disabled:opacity-50 disabled:active:scale-100 ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Circular interest control with Instagram/"For You"-style gradient progress ring.
 * Ring fills over `armDurationMs`; parent commits when the timer ends.
 * Tap again while arming cancels.
 */
export function InterestCircleButton({
  onClick,
  disabled,
  pulseKey = 0,
  ariaLabel,
  className = '',
  style,
  children,
  arming = false,
  armKey = 0,
  armDurationMs = INTEREST_ARM_MS,
}) {
  const gradId = useId().replace(/:/g, '');
  const [ringKey, setRingKey] = useState(0);
  const stroke = 3.25;
  const radius = (FAB_RING_PX - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const inset = (FAB_RING_PX - FAB_ACTION_PX) / 2;

  useEffect(() => {
    if (!pulseKey) return;
    setRingKey(pulseKey);
  }, [pulseKey]);

  return (
    <div
      className="relative flex-shrink-0"
      style={{ width: FAB_RING_PX, height: FAB_RING_PX }}
    >
      <svg
        className="absolute inset-0 pointer-events-none overflow-visible"
        width={FAB_RING_PX}
        height={FAB_RING_PX}
        viewBox={`0 0 ${FAB_RING_PX} ${FAB_RING_PX}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`interest-arm-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FACC15" />
            <stop offset="30%" stopColor="#F97316" />
            <stop offset="60%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <g transform={`rotate(-90 ${FAB_RING_PX / 2} ${FAB_RING_PX / 2})`}>
          <circle
            cx={FAB_RING_PX / 2}
            cy={FAB_RING_PX / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-[#E8DDD4] dark:text-border"
            opacity={arming ? 0.95 : 0.4}
          />
          {arming ? (
            <motion.circle
              key={`interest-arm-${armKey}`}
              cx={FAB_RING_PX / 2}
              cy={FAB_RING_PX / 2}
              r={radius}
              fill="none"
              stroke={`url(#interest-arm-grad-${gradId})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: Math.max(armDurationMs, 1) / 1000, ease: 'linear' }}
            />
          ) : null}
        </g>
      </svg>

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-busy={arming || undefined}
        style={{
          ...style,
          width: FAB_ACTION_PX,
          height: FAB_ACTION_PX,
          top: inset,
          left: inset,
        }}
        className={`absolute rounded-full shadow-[0_8px_24px_rgba(107,20,40,0.22)] inline-flex items-center justify-center disabled:opacity-60 active:scale-95 transition-transform ${className}`}
      >
        {ringKey > 0 && !arming ? (
          <motion.span
            key={`interest-pulse-${ringKey}`}
            className="absolute inset-0 rounded-full border-2 border-[#E8D5A3] pointer-events-none"
            initial={{ scale: 1, opacity: 0.95 }}
            animate={{ scale: 1.18, opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            aria-hidden="true"
          />
        ) : null}
        {children}
      </button>
    </div>
  );
}

/**
 * Phase 1 — PWA sticky mini-header (Tal scrolled chrome).
 */
export function ProfilePwaStickyHeader({
  fullName,
  subtitle,
  avatarUrl = null,
  showAvatar = true,
  largeTitle = false,
  verified = false,
  isOwnProfile = false,
  visible = true,
  onBack,
  onEdit,
  onSettings = null,
  onPreview = null,
  onShortlist,
  onOpenMore = null,
  shortlisted = false,
  shortlistDisabled = false,
  moreDisabled = false,
  goBackLabel,
  editLabel,
  settingsLabel = null,
  previewLabel,
  moreLabel,
}) {
  const { t } = useTranslation();
  const resolvedGoBack = goBackLabel ?? t('profileView.goBack');
  const resolvedEdit = editLabel ?? t('profileView.editProfile');
  const resolvedSettings = settingsLabel ?? t('profileView.photo.settings');
  const resolvedPreview = previewLabel ?? t('profileView.pwa.preview');
  const resolvedMore = moreLabel ?? t('profileView.pwa.moreOptions');
  const initials = initialsFromName(fullName);

  return (
    <header
      data-profile-story-shell="sticky-header"
      aria-hidden={!visible}
      className={`fixed top-0 inset-x-0 z-40 shrink-0 bg-[#F7F3EE] dark:bg-background border-b border-[#E8DDD4] dark:border-border pt-[env(safe-area-inset-top)] transition-all duration-200 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-full pointer-events-none'
      }`}
    >
      <div className={`px-3 sm:px-4 flex items-center justify-between gap-2 ${largeTitle ? 'pt-3 pb-3 min-h-[56px]' : 'py-2 min-h-[56px]'}`}>
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-12 h-12 rounded-full flex items-center justify-center text-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors flex-shrink-0"
              aria-label={resolvedGoBack}
              tabIndex={visible ? 0 : -1}
            >
              <ChevronLeft className="w-6 h-6" strokeWidth={2.25} />
            </button>
          ) : null}

          {showAvatar ? (
            avatarUrl ? (
              <span className="w-9 h-9 rounded-full flex-shrink-0 overflow-hidden ring-2 ring-[#E8D5A3]/60 dark:ring-[#C4A052]/35">
                <ImageWithFallback src={avatarUrl} alt="" className="w-full h-full object-cover" />
              </span>
            ) : (
              <span
                className="w-9 h-9 rounded-full flex-shrink-0 inline-flex items-center justify-center text-sm font-semibold text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
                aria-hidden="true"
              >
                {initials}
              </span>
            )
          ) : null}

          <div className="text-left min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1
                className={`min-w-0 truncate text-[#4A0D1C] dark:text-foreground leading-none ${
                  largeTitle
                    ? 'font-semibold text-[2.15rem] tracking-tight'
                    : 'font-semibold text-[15px]'
                }`}
                title={fullName}
              >
                {fullName}
              </h1>
              {verified ? (
                <span className="shrink-0 inline-flex items-center self-center" aria-label={t('profileView.pwa.verified')}>
                  <BadgeCheck
                    className="w-[1.15em] h-[1.15em] text-white fill-[#22C55E]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </span>
              ) : null}
            </div>
            {subtitle ? (
              <p className="text-[11px] text-[#7A5C20] dark:text-muted-foreground truncate mt-0.5" title={subtitle}>
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="relative flex items-center gap-1.5 flex-shrink-0">
          {isOwnProfile ? (
            <>
              {onEdit ? (
                <button
                  type="button"
                  onClick={onEdit}
                  tabIndex={visible ? 0 : -1}
                  aria-label={resolvedEdit}
                  className="w-12 h-12 rounded-full flex items-center justify-center text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors"
                >
                  <UserPen className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
              {onPreview ? (
                <button
                  type="button"
                  onClick={onPreview}
                  tabIndex={visible ? 0 : -1}
                  aria-label={resolvedPreview}
                  className="w-12 h-12 rounded-full flex items-center justify-center text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors"
                >
                  <Eye className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
              {onSettings ? (
                <button
                  type="button"
                  onClick={onSettings}
                  tabIndex={visible ? 0 : -1}
                  aria-label={resolvedSettings}
                  className="w-12 h-12 rounded-full flex items-center justify-center text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors"
                >
                  <Settings className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
            </>
          ) : (
            <>
              {onShortlist ? (
                <button
                  type="button"
                  onClick={onShortlist}
                  disabled={shortlistDisabled}
                  tabIndex={visible ? 0 : -1}
                  aria-label={shortlisted ? t('profileView.photo.shortlisted') : t('profileView.photo.shortlist')}
                  aria-pressed={shortlisted}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-50 ${
                    shortlisted
                      ? 'text-[#F59E0B]'
                      : 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10'
                  }`}
                >
                  {shortlisted ? (
                    <Bookmark className="w-6 h-6 fill-current" aria-hidden="true" />
                  ) : (
                    <BookmarkPlus className="w-6 h-6" aria-hidden="true" />
                  )}
                </button>
              ) : null}
              {onOpenMore ? (
                <button
                  type="button"
                  onClick={onOpenMore}
                  disabled={moreDisabled}
                  tabIndex={visible ? 0 : -1}
                  aria-label={resolvedMore}
                  className="w-12 h-12 rounded-full flex items-center justify-center text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  <EllipsisVertical className="w-6 h-6" strokeWidth={2} />
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * PWA floating action bar — Hide (left) · Interest + Chat (right).
 * Matches Discover glance layout; Unhide replaces Hide when profile is skipped.
 */
export function ProfilePwaFabBar({
  interestArm,
  clearInterestArm,
  interactionLoading,
  onHideProfile = null,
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
  onDenyInterest = null,
  onToggleInterest,
  blocked = false,
  profileHidden = false,
  barHidden = false,
  interestPulseKey = 0,
  armDurationMs = INTEREST_ARM_MS,
  revokeWarningTitle = 'Removing interest',
  revokeWarningBody = 'Interest will be removed when the coloured circle finishes. Tap Keep or the button again to cancel.',
  revokeKeepLabel = 'Keep',
  denyLabel = 'Deny interest',
  denyWarningTitle = 'Denying interest',
  denyWarningBody = 'This interest will be denied when the coloured circle finishes. Tap Keep or the button again to cancel.',
  denyKeepLabel = 'Keep',
  sendWarningTitle = 'Sending your interest request',
  sendWarningBody = 'Your request will be sent when the coloured circle finishes. Tap Cancel if you change your mind.',
  acceptWarningTitle = 'Accepting this interest',
  acceptWarningBody = 'You will match when the coloured circle finishes. Tap Cancel if you change your mind.',
  armCancelLabel,
}) {
  const { t } = useTranslation();
  const arming = Boolean(interestArm);
  const isDenying = arming && interestArm.action === 'deny';
  const isAccepting = arming && interestArm.action === 'accept';
  const isSending = arming && interestArm.action === 'send';
  const isRevoking = arming && (interestArm.action === 'revoke' || (interestArm.nextActive === false && interestArm.action !== 'deny'));
  const interestArming = arming && !isDenying;
  const pendingIncoming = Boolean(interestReceived && !interestSent);
  const interestLabel = interestArming
    ? (isAccepting
      ? t('profileView.pwa.acceptingInterest')
      : isRevoking
        ? t('profileView.pwa.removingInterest')
        : t('profileView.pwa.sendingInterest'))
    : pendingIncoming
      ? t('profileView.pwa.acceptInterest')
      : interestSent
        ? (interestAccepted ? t('profileView.pwa.matched') : t('profileView.pwa.interestSent'))
        : (interestDenied || denied ? t('profileView.pwa.sendInterestAgain') : t('profileView.pwa.sendInterest'));
  const denyAriaLabel = isDenying ? t('profileView.pwa.denyingInterestCancel') : denyLabel;

  const bannerTone = isDenying
    ? 'deny'
    : isRevoking
      ? 'revoke'
      : isAccepting
        ? 'accept'
        : isSending
          ? 'send'
          : null;

  const bannerTitle = bannerTone === 'deny'
    ? denyWarningTitle
    : bannerTone === 'revoke'
      ? revokeWarningTitle
      : bannerTone === 'accept'
        ? acceptWarningTitle
        : sendWarningTitle;
  const bannerBody = bannerTone === 'deny'
    ? denyWarningBody
    : bannerTone === 'revoke'
      ? revokeWarningBody
      : bannerTone === 'accept'
        ? acceptWarningBody
        : sendWarningBody;
  const bannerActionLabel = (bannerTone === 'deny' || bannerTone === 'revoke')
    ? (bannerTone === 'deny' ? denyKeepLabel : revokeKeepLabel)
    : armCancelLabel;
  const bannerIsCaution = bannerTone === 'deny' || bannerTone === 'revoke';

  const handleInterestClick = () => {
    if (arming) {
      clearInterestArm?.();
      return;
    }
    if (pendingIncoming) {
      onAcceptInterest?.();
      return;
    }
    onToggleInterest?.();
  };

  const handleDenyClick = () => {
    if (isDenying) {
      clearInterestArm?.();
      return;
    }
    if (arming) {
      clearInterestArm?.();
    }
    onDenyInterest?.();
  };

  return (
    <div
      className={`lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none transition-[transform,opacity] duration-300 ease-out ${
        barHidden ? 'translate-y-[calc(100%+1.25rem)] opacity-0' : 'translate-y-0 opacity-100'
      }`}
      style={{ bottom: PROFILE_PWA_DOCK_BOTTOM }}
      data-profile-story-shell="fab-bar"
      aria-hidden={barHidden}
    >
      <div className={`mx-auto max-w-md ${barHidden ? 'pointer-events-none' : 'pointer-events-auto'}`}>
        {bannerTone ? (
          <div
            role="status"
            aria-live="polite"
            className={`mb-2.5 mx-auto max-w-sm rounded-2xl backdrop-blur-md shadow-[0_10px_28px_rgba(61,15,26,0.14)] px-3.5 py-3.5 flex items-start gap-3 border ${
              bannerTone === 'deny'
                ? 'border-[#F87171]/45 bg-[#FEF2F2]/95 dark:bg-[#2a1515]/95 dark:border-[#F87171]/35'
                : bannerTone === 'revoke'
                  ? 'border-[#F59E0B]/45 bg-[#FFFBEB]/95 dark:bg-[#2a2114]/95 dark:border-[#F59E0B]/35'
                  : bannerTone === 'accept'
                    ? 'border-[#86EFAC]/55 bg-[#F0FDF4]/95 dark:bg-[#14241a]/95 dark:border-[#22C55E]/35'
                    : 'border-[#6B1428]/30 bg-[#FDF8F3]/95 dark:bg-[#121212]/95 dark:border-[#E8D5A3]/30'
            }`}
          >
            <span
              className={`mt-0.5 w-9 h-9 rounded-full inline-flex items-center justify-center flex-shrink-0 ${
                bannerTone === 'deny'
                  ? 'bg-[#FEE2E2] dark:bg-[#3d1515] text-[#B91C1C] dark:text-[#FCA5A5]'
                  : bannerTone === 'revoke'
                    ? 'bg-[#FEF3C7] dark:bg-[#3d2e12] text-[#B45309] dark:text-[#FBBF24]'
                    : bannerTone === 'accept'
                      ? 'bg-[#DCFCE7] dark:bg-[#163022] text-[#15803D] dark:text-[#86EFAC]'
                      : 'bg-[#F3E8EC] dark:bg-[#2a1a22] text-[#6B1428] dark:text-[#E8D5A3]'
              }`}
            >
              {bannerTone === 'deny' || bannerTone === 'revoke' ? (
                <AlertTriangle className="w-[18px] h-[18px]" strokeWidth={2.25} aria-hidden="true" />
              ) : bannerTone === 'accept' ? (
                <Check className="w-[18px] h-[18px]" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Handshake className="w-[18px] h-[18px]" strokeWidth={2.25} aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p
                className={`text-[15px] font-semibold leading-snug ${
                  bannerTone === 'deny'
                    ? 'text-[#991B1B] dark:text-[#FECACA]'
                    : bannerTone === 'revoke'
                      ? 'text-[#92400E] dark:text-[#FDE68A]'
                      : bannerTone === 'accept'
                        ? 'text-[#166534] dark:text-[#BBF7D0]'
                        : 'text-[#3D0F1A] dark:text-[#F5E6C8]'
                }`}
              >
                {bannerTitle}
              </p>
              <p
                className={`text-[13px] leading-snug mt-1 ${
                  bannerTone === 'deny'
                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]/90'
                    : bannerTone === 'revoke'
                      ? 'text-[#A16207] dark:text-[#E8D5A3]/90'
                      : bannerTone === 'accept'
                        ? 'text-[#15803D] dark:text-[#86EFAC]/90'
                        : 'text-[#5C4033] dark:text-muted-foreground'
                }`}
              >
                {bannerBody}
              </p>
            </div>
            <button
              type="button"
              onClick={clearInterestArm}
              className={`min-h-[40px] px-3 rounded-full text-[13px] font-semibold flex-shrink-0 ${
                bannerIsCaution
                  ? bannerTone === 'deny'
                    ? 'text-[#991B1B] dark:text-[#FECACA] hover:bg-[#FEE2E2]/80 dark:hover:bg-[#3d1515]'
                    : 'text-[#92400E] dark:text-[#FDE68A] hover:bg-[#FEF3C7]/80 dark:hover:bg-[#3d2e12]'
                  : bannerTone === 'accept'
                    ? 'text-[#166534] dark:text-[#BBF7D0] hover:bg-[#DCFCE7]/80 dark:hover:bg-[#163022]'
                    : 'text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#F3E8EC]/80 dark:hover:bg-[#2a1a22]'
              }`}
            >
              {bannerActionLabel}
            </button>
          </div>
        ) : null}

        <div
          className="flex items-end justify-between gap-3"
          style={{ minHeight: showMessage ? FAB_RING_PX + 64 + 12 : FAB_RING_PX }}
        >
          {profileHidden ? (
            <FabCircleButton
              onClick={onUnhideProfile}
              disabled={hideProfileDisabled}
              ariaLabel={t('profileView.pwa.unhideProfile')}
              className="text-[#374151] dark:text-muted-foreground"
            >
              <Eye className={FAB_ACTION_ICON} />
            </FabCircleButton>
          ) : (
            <FabCircleButton
              onClick={onHideProfile}
              disabled={hideProfileDisabled || arming || !onHideProfile}
              ariaLabel={t('profileView.pwa.hideProfile')}
              className="text-[#374151] dark:text-muted-foreground"
            >
              <X className={FAB_ACTION_ICON} strokeWidth={2.25} />
            </FabCircleButton>
          )}

          <div className="flex flex-col items-end gap-3">
            {showMessage ? (
              <FabCircleButton
                onClick={onMessage}
                disabled={messageDisabled}
                ariaLabel={t('profileView.pwa.sendMessage')}
                className="text-[#6B1428] dark:text-[#E8D5A3] border-[#6B1428]/35 dark:border-[#E8D5A3]/40"
              >
                <MessageCircle className={FAB_ACTION_ICON} />
              </FabCircleButton>
            ) : null}

            <div className="flex items-center gap-3">
              {pendingIncoming && onDenyInterest ? (
                <InterestCircleButton
                  onClick={handleDenyClick}
                  disabled={interactionLoading || blocked || profileHidden}
                  ariaLabel={denyAriaLabel}
                  arming={isDenying}
                  armKey={interestArm?.armKey || 0}
                  armDurationMs={armDurationMs}
                  className="bg-[#FDF8F3]/95 dark:bg-[#121212]/95 text-[#B91C1C] border border-[#FECACA] dark:border-[#7f1d1d]/60 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
                >
                  <Ban className={FAB_ACTION_ICON} />
                </InterestCircleButton>
              ) : null}

              <InterestCircleButton
                onClick={handleInterestClick}
                disabled={interactionLoading || blocked || profileHidden}
                pulseKey={interestPulseKey}
                ariaLabel={interestLabel}
                arming={interestArming}
                armKey={interestArm?.armKey || 0}
                armDurationMs={armDurationMs}
                className={
                  pendingIncoming
                    ? 'bg-[#22C55E] text-white'
                    : !interestArming && interestSent
                      ? 'bg-[#22C55E] text-white'
                      : 'text-white'
                }
                style={
                  pendingIncoming || (!interestArming && interestSent)
                    ? undefined
                    : { background: PRIMARY_BTN_GRADIENT }
                }
              >
                {pendingIncoming ? (
                  <Check className={FAB_ACTION_ICON} />
                ) : (
                  <Handshake className={FAB_ACTION_ICON} />
                )}
              </InterestCircleButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
