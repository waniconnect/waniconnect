const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-[#2d3148]';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-[#252a3f]';

function Bone({ className = '' }) {
  return <div className={`${bone} ${className}`} aria-hidden="true" />;
}

function SoftBone({ className = '' }) {
  return <div className={`${boneSoft} ${className}`} aria-hidden="true" />;
}

/** Mirrors a conversation list row: avatar + name/time + preview. */
export function ConversationRowSkeleton() {
  return (
    <div
      className="w-full flex items-center gap-3 px-4 py-3.5 sm:rounded-none rounded-2xl sm:mx-0 mx-2 my-1.5 sm:my-0 sm:border-b border-[#E8DDD4]/70 dark:border-[#202432]"
      aria-hidden="true"
    >
      <Bone className="w-12 h-12 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Bone className="h-4 w-[42%] max-w-[160px] rounded-md" />
          <SoftBone className="h-3 w-10 rounded-md shrink-0" />
        </div>
        <Bone className="h-3.5 w-[78%] max-w-[240px] rounded-md" />
      </div>
    </div>
  );
}

export function ConversationsListSkeleton({ count = 8 }) {
  return (
    <div
      className="py-1"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading conversations"
    >
      {Array.from({ length: count }, (_, index) => (
        <ConversationRowSkeleton key={index} />
      ))}
    </div>
  );
}

function MessageBubbleBone({ mine = false, widthClass = 'w-[55%]' }) {
  return (
    <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
      {!mine ? <Bone className="w-7 h-7 rounded-full shrink-0 mb-1" /> : null}
      <div className={`${widthClass} max-w-[78%] space-y-1.5 ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
        <Bone className={`h-11 w-full rounded-2xl ${mine ? 'rounded-br-md' : 'rounded-bl-md'}`} />
      </div>
    </div>
  );
}

/** Message list placeholders while a conversation thread loads. */
export function ChatThreadMessagesSkeleton() {
  return (
    <div
      className="space-y-3 py-1"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading messages"
    >
      <div className="flex items-center gap-3 my-1">
        <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-[#2d3148]" />
        <SoftBone className="h-5 w-14 rounded-full" />
        <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-[#2d3148]" />
      </div>
      <MessageBubbleBone mine={false} widthClass="w-[62%]" />
      <MessageBubbleBone mine widthClass="w-[48%]" />
      <MessageBubbleBone mine={false} widthClass="w-[70%]" />
      <MessageBubbleBone mine widthClass="w-[40%]" />
      <MessageBubbleBone mine={false} widthClass="w-[55%]" />
      <MessageBubbleBone mine widthClass="w-[66%]" />
      <MessageBubbleBone mine={false} widthClass="w-[44%]" />
    </div>
  );
}

/** Full thread chrome skeleton (header + bubbles + composer) for cold open. */
export function ChatThreadSkeleton() {
  return (
    <div
      className="flex flex-col h-full min-h-0 overflow-hidden bg-[#F7F3EE] dark:bg-[#141726]"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading chat"
    >
      <div className="shrink-0 border-b border-[#E8DDD4] dark:border-[#2d3148] px-3 sm:px-5 pb-2.5 sm:pb-3 pt-[max(0.35rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bone className="sm:hidden w-10 h-10 rounded-full shrink-0" />
            <Bone className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0" />
            <div className="min-w-0 space-y-1.5">
              <Bone className="h-4 w-28 rounded-md" />
              <SoftBone className="h-3 w-16 rounded-md" />
            </div>
          </div>
          <Bone className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden px-3 sm:px-5 py-3 sm:py-5">
        <ChatThreadMessagesSkeleton />
      </div>

      <div className="shrink-0 border-t border-[#E8DDD4] dark:border-[#2d3148] px-3 sm:px-5 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <SoftBone className="flex-1 h-11 rounded-2xl" />
          <Bone className="w-11 h-11 rounded-full shrink-0" />
        </div>
      </div>
    </div>
  );
}
