import { Check, MessageCircle } from 'lucide-react';
import { FlowScreen } from './SignupFlowShell';

/**
 * Shown right after a creator enters the candidate WhatsApp number and the
 * account + invite are created. Lets them fill more profile fields now or later.
 */
export function CreatorInviteSuccess({
  candidateFirstName,
  creatorFirstName,
  progress,
  onFillDetails,
  onContinueLater,
  onBack,
}) {
  const candidate = String(candidateFirstName || '').trim() || 'them';
  const creator = String(creatorFirstName || '').trim() || 'you';
  const candidateLabel = candidate === 'them' ? 'the candidate' : candidate;

  return (
    <FlowScreen
      progress={progress}
      stepLabel="Invite sent"
      titleEyebrow="Success"
      title="You're all set"
      subtitle={`We've sent a WhatsApp invite to ${candidateLabel}. ${creator === 'you' ? 'You' : creator} or ${candidateLabel} can finish the profile later from Home.`}
      onNext={onFillDetails}
      nextLabel="I'd like to fill the details"
      showBack={Boolean(onBack)}
      onBack={onBack}
      onSkip={onContinueLater}
      skipLabel="Continue later"
      bodyKey="creator-invite-success"
    >
      <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-4 space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#16A34A] text-white flex-shrink-0">
            <Check className="w-5 h-5" strokeWidth={3} />
          </span>
          <div>
            <p className="text-[16px] font-semibold text-[#14532D]">Account created</p>
            <p className="mt-1 text-[14px] text-[#166534]">
              {candidateLabel}&apos;s profile is ready. Matching details can be added whenever it suits you.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8DDD4] bg-white px-4 py-4 flex items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-[#F8ECEF] text-[#6B1428] flex-shrink-0">
          <MessageCircle className="w-5 h-5" strokeWidth={2.25} />
        </span>
        <div>
          <p className="text-[16px] font-semibold text-[#1A1A1A]">Invite on the way</p>
          <p className="mt-1 text-[14px] text-[#6B5344]">
            {candidateLabel} can open the invite, set their login, and update the same shared profile.
          </p>
        </div>
      </div>

      <p className="text-[14px] leading-snug text-[#6B5344]">
        If you have a few minutes, you can keep filling details now — or continue later from Home whenever you or {candidateLabel} are ready.
      </p>
    </FlowScreen>
  );
}
