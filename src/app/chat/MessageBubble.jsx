import { Check, CheckCheck } from 'lucide-react';

export function MessageBubble({
  item,
  mine,
  myReadReceiptsEnabled = true,
  formatTime,
  textHeading,
  textBrand,
  protectedBubbleStyle,
  primaryGradient,
  onOpenAttachment,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onToggleReaction,
}) {
  const reactions = Array.isArray(item.reactions) ? item.reactions : [];
  const myReaction = reactions.find((reaction) => reaction.reactedByMe);
  const showBlueTicks = Boolean(myReadReceiptsEnabled && item.readAt);

  return (
    <div className={`max-w-[82%] sm:max-w-[62%] ${mine ? 'items-end' : 'items-start'} flex flex-col ${reactions.length ? 'pb-7' : ''}`}>
      <div className="relative">
        <div
          className={`relative min-w-[86px] px-3.5 sm:px-4 pt-2.5 pb-2.5 rounded-[22px] text-sm leading-relaxed touch-manipulation ${
            mine
              ? 'text-white rounded-br-md'
              : `bg-white dark:bg-card ${textHeading} rounded-bl-md border border-[#EEE2D7] dark:border-elevated`
          }`}
          style={mine ? { ...protectedBubbleStyle, background: primaryGradient } : protectedBubbleStyle}
          onPointerDown={(event) => onPointerDown(item, event)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onContextMenu={(event) => {
            event.preventDefault();
            onPointerDown(item, event, { immediate: true });
          }}
        >
          {item.replyTo ? (
            <div className={`mb-2 rounded-2xl px-3 py-2 text-xs ${mine ? 'bg-white/15 text-white/85' : 'bg-[#F8F1E8] dark:bg-muted text-[#6B7280] dark:text-muted-foreground'}`}>
              <p className="font-semibold mb-0.5">Reply</p>
              <p className="truncate">{item.replyTo.content || item.replyTo.previewText || 'Attachment'}</p>
            </div>
          ) : null}

          {item.deletedAt ? (
            <p className={`${mine ? 'text-white/80' : 'text-[#6B7280] dark:text-muted-foreground'} italic`}>
              This message was deleted
            </p>
          ) : item.content ? (
            <p className="whitespace-pre-wrap">{item.content}</p>
          ) : item.attachments?.length ? null : (
            <p className={`${mine ? 'text-white/70' : 'text-[#9CA3AF] dark:text-muted-foreground'} italic`}>
              Message unavailable
            </p>
          )}

          {item.attachments?.length > 0 && !item.deletedAt ? (
            <div className="mt-2 space-y-1">
              {item.attachments.map((attachment) => (
                <button
                  key={attachment.id}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenAttachment?.(attachment);
                  }}
                  className={`block w-full text-left text-xs underline ${mine ? 'text-[#E8D5A3]' : textBrand}`}
                >
                  {attachment.fileName}
                </button>
              ))}
            </div>
          ) : null}

          <div className={`mt-1.5 flex items-center justify-end gap-1 ${mine ? 'text-white/80' : 'text-[#6B7280] dark:text-muted-foreground'}`}>
            <span className="text-[11px] leading-none">{formatTime(item.sentAt)}</span>
            {mine &&
              (showBlueTicks ? (
                <CheckCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
              ) : item.deliveredAt ? (
                <CheckCheck className="w-3.5 h-3.5 text-white/80" />
              ) : (
                <Check className="w-3.5 h-3.5 text-white/80" />
              ))}
          </div>
        </div>

        {reactions.length ? (
          <div className={`absolute ${mine ? 'right-3' : 'left-3'} -bottom-5 flex items-center gap-1 rounded-full bg-white dark:bg-muted border border-[#E8DDD4] dark:border-border px-2 py-1 shadow-sm`}>
            {reactions.map((reaction) => (
              <button
                key={reaction.reactionKey}
                type="button"
                onClick={() => onToggleReaction(item.id, reaction.reactionKey)}
                className={`flex items-center gap-1 text-[15px] ${reaction.reactedByMe ? 'opacity-100' : 'opacity-80'}`}
              >
                <span>{reaction.reactionKey}</span>
                {reaction.count > 1 ? <span className="text-[11px] text-[#6B7280] dark:text-muted-foreground">{reaction.count}</span> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
