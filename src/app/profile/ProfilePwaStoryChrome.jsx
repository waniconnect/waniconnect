import { BookmarkPlus, ChevronLeft, Flag, Handshake, Heart, MessageCircle, MoreHorizontal, Share2, Check, UserX, X } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

function initialsFromName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

/**
 * Phase 1 — PWA sticky mini-header (Tal scrolled chrome).
 * Hidden until hero leaves view; does not own dossier fields.
 */
export function ProfilePwaStickyHeader({
  fullName,
  subtitle,
  avatarUrl = null,
  verified = false,
  isOwnProfile = false,
  visible = true,
  onBack,
  onEdit,
  onShare,
  onShortlist,
  shortlisted = false,
  shareDisabled = false,
  shortlistDisabled = false,
  goBackLabel = 'Go back',
  editLabel = 'Edit',
}) {
  const initials = initialsFromName(fullName);

  return (
    <header
      data-profile-story-shell="sticky-header"
      aria-hidden={!visible}
      className={`fixed top-0 inset-x-0 z-40 border-b border-[#E5E7EB]/80 dark:border-[#2d3148] px-3 min-h-[60px] box-border flex items-center justify-between shrink-0 pt-[env(safe-area-inset-top)] bg-white/95 dark:bg-[#1c1f2e]/95 backdrop-blur-md transition-all duration-200 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-full pointer-events-none'
      }`}
    >
      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F3F4F6] dark:hover:bg-[#252a3f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
          aria-label={goBackLabel}
          tabIndex={visible ? 0 : -1}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="min-w-0 flex items-center gap-2.5">
          {avatarUrl ? (
            <span className="w-10 h-10 rounded-full flex-shrink-0 overflow-hidden border border-[#E5E7EB] dark:border-[#2d3148]">
              <ImageWithFallback src={avatarUrl} alt="" className="w-full h-full object-cover" />
            </span>
          ) : (
            <span
              className="w-10 h-10 rounded-full flex-shrink-0 inline-flex items-center justify-center text-sm font-semibold text-[#6B1428] bg-[#F3F4F6] dark:bg-[#252a3f] dark:text-[#E8D5A3]"
              aria-hidden="true"
            >
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] truncate leading-tight flex items-center gap-1">
              <span className="truncate">{fullName}</span>
              {verified ? (
                <Check className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0" strokeWidth={2.5} aria-label="Verified" />
              ) : null}
            </p>
            {subtitle ? (
              <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] truncate leading-tight mt-0.5">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0 pl-2">
        {isOwnProfile ? (
          <button
            type="button"
            onClick={onEdit}
            tabIndex={visible ? 0 : -1}
            className="flex items-center gap-2 text-sm font-semibold text-white min-h-[40px] px-3 py-2 rounded-full hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {editLabel}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onShortlist}
              disabled={shortlistDisabled}
              tabIndex={visible ? 0 : -1}
              aria-label={shortlisted ? 'Shortlisted' : 'Shortlist'}
              className={`min-h-[44px] min-w-[44px] rounded-full border inline-flex items-center justify-center transition-colors disabled:opacity-50 ${
                shortlisted
                  ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B12]'
                  : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#374151] dark:text-[#9CA3AF] bg-white dark:bg-[#252a3f]'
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
              className="min-h-[44px] min-w-[44px] rounded-full border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] text-[#374151] dark:text-[#9CA3AF] inline-flex items-center justify-center disabled:opacity-50"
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
 * Phase 1 — PWA floating action bar (Tal-style pill).
 * Primary: dismiss · interest · message. Like / more stay available.
 */
export function ProfilePwaFabBar({
  compactMoreRef,
  moreOpen,
  setMoreOpen,
  interestArm,
  clearInterestArm,
  confirmArmedInterest,
  interactionLoading,
  armHintSend,
  armHintRevoke,
  armCancel,
  armConfirmSend,
  armConfirmRevoke,
  armSending,
  armRemoving,
  onDismiss,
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
  hidden = false,
  liked = false,
  onLike,
  likeBurst = 0,
  likeLabel,
  likedLabel,
  onBlock,
  onReport,
  reportDisabled = false,
  blockLoading = false,
  isBlocked = false,
  blockLabel,
  unblockLabel,
  reportLabel,
  moreLabel = 'More',
}) {
  return (
    <div
      className="lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none bottom-[calc(3.75rem+env(safe-area-inset-bottom))]"
      data-profile-story-shell="fab-bar"
    >
      <div className="pointer-events-auto mx-auto max-w-md" ref={compactMoreRef}>
        {interestArm ? (
          <div className="mb-2 rounded-2xl border border-[#6B1428]/30 dark:border-[#E8D5A350] bg-white/95 dark:bg-[#1c1f2e]/95 backdrop-blur-md shadow-[0px_8px_28px_rgba(0,0,0,0.14)] p-2">
            <p className="text-xs text-[#6B5344] dark:text-[#9CA3AF] px-1 mb-1.5" role="status">
              {interestArm.nextActive ? armHintSend : armHintRevoke}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearInterestArm}
                disabled={interactionLoading}
                className="min-h-[44px] px-4 rounded-full border border-[#E8DDD4] dark:border-[#2d3148] text-sm font-semibold text-[#4B5563] dark:text-[#9CA3AF] disabled:opacity-60"
              >
                {armCancel}
              </button>
              <button
                type="button"
                onClick={confirmArmedInterest}
                disabled={interactionLoading}
                className="flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white disabled:opacity-60"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                {interactionLoading
                  ? (interestArm.nextActive ? armSending : armRemoving)
                  : interestArm.nextActive
                    ? armConfirmSend
                    : armConfirmRevoke}
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex items-center gap-2.5 py-1">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close profile"
            className="w-14 h-14 rounded-full bg-white/95 dark:bg-[#1c1f2e]/95 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_8px_24px_rgba(0,0,0,0.12)] inline-flex items-center justify-center text-[#1A1A1A] dark:text-[#e8e9f3] active:scale-90 transition-transform flex-shrink-0"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="flex-1 min-h-[56px] rounded-full bg-white/95 dark:bg-[#1c1f2e]/95 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-md flex items-stretch overflow-hidden">
            {interestReceived && !interestSent && !denied ? (
              <button
                type="button"
                onClick={onAcceptInterest}
                disabled={interactionLoading || blocked || hidden}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[#166534] disabled:opacity-60 active:bg-[#F0FDF4]"
                aria-label="Accept interest"
              >
                <Check className="w-5 h-5" />
                <span className="text-[10px] font-semibold leading-none">Accept</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleInterest}
                disabled={interactionLoading || blocked || hidden || interestDenied}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 disabled:opacity-60 active:bg-[#FDF8F3] ${
                  interestSent ? 'text-[#166534]' : 'text-[#6B1428] dark:text-[#E8D5A3]'
                }`}
                aria-label={interestSent ? (interestAccepted ? 'Matched' : 'Interest sent') : 'Send interest'}
              >
                <Handshake className="w-5 h-5" />
                <span className="text-[10px] font-semibold leading-none">
                  {interestSent ? (interestAccepted ? 'Matched' : 'Sent') : 'Interest'}
                </span>
              </button>
            )}

            <span className="w-px self-stretch bg-[#E8DDD4] dark:bg-[#2d3148] my-2" aria-hidden="true" />

            {showMessage ? (
              <button
                type="button"
                onClick={onMessage}
                disabled={messageDisabled}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[#6B1428] dark:text-[#E8D5A3] disabled:opacity-40 active:bg-[#FDF8F3]"
                aria-label="Send Message"
              >
                <MessageCircle className="w-5 h-5" />
                <span className="text-[10px] font-semibold leading-none">Message</span>
              </button>
            ) : null}

            <span className="w-px self-stretch bg-[#E8DDD4] dark:bg-[#2d3148] my-2" aria-hidden="true" />

            <button
              type="button"
              onClick={onLike}
              disabled={interactionLoading || hidden || blocked}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 disabled:opacity-60 active:bg-[#FDF8F3] ${
                liked ? 'text-[#E84393]' : 'text-[#6B5344] dark:text-[#9CA3AF]'
              }`}
              aria-label={liked ? likedLabel : likeLabel}
            >
              <span key={`like-mob-${likeBurst}`} className="inline-flex">
                <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
              </span>
              <span className="text-[10px] font-semibold leading-none">Like</span>
            </button>

            <span className="w-px self-stretch bg-[#E8DDD4] dark:bg-[#2d3148] my-2" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-label={moreLabel}
              className="w-[3.25rem] flex flex-col items-center justify-center gap-0.5 text-[#6B5344] dark:text-[#9CA3AF] active:bg-[#FDF8F3] flex-shrink-0"
            >
              <MoreHorizontal className="w-5 h-5" />
              <span className="text-[10px] font-semibold leading-none">More</span>
            </button>
          </div>
        </div>

        {moreOpen && (
          <div className="mt-2 mx-auto max-w-xs rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] shadow-[0px_8px_28px_rgba(0,0,0,0.14)] overflow-hidden">
            <button
              type="button"
              onClick={() => { setMoreOpen(false); onBlock?.(); }}
              disabled={blockLoading}
              className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm disabled:opacity-60 ${
                isBlocked ? 'text-[#EF4444]' : 'text-[#374151] dark:text-[#e8e9f3]'
              } hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]`}
            >
              <UserX className="w-4 h-4" />
              {isBlocked ? unblockLabel : blockLabel}
            </button>
            <button
              type="button"
              onClick={() => { setMoreOpen(false); onReport?.(); }}
              disabled={reportDisabled}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-[#EF4444] hover:bg-[#FEF2F2] disabled:opacity-60"
            >
              <Flag className="w-4 h-4" />
              {reportLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
