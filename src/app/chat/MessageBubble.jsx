import { memo } from 'react';
import { Check, CheckCheck } from 'lucide-react';

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;

export function normalizeLinkForOpen(rawLink) {
  const text = String(rawLink || '').trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) return text;
  if (/^www\./i.test(text)) return `https://${text}`;
  return null;
}

function renderMessageContentWithLinks(content, linkClassName, onLinkClick) {
  const raw = String(content || '');
  if (!raw.trim()) return null;

  const lines = raw.split('\n');
  return lines.map((line, lineIndex) => {
    const segments = line.split(URL_PATTERN);
    return (
      <span key={`line-${lineIndex}`}>
        {segments.map((segment, segmentIndex) => {
          if (!segment) return null;
          const isUrl = /^(?:https?:\/\/|www\.)[^\s<>"']+$/i.test(segment);
          if (!isUrl) {
            return <span key={`text-${lineIndex}-${segmentIndex}`}>{segment}</span>;
          }
          const href = normalizeLinkForOpen(segment);
          if (!href) {
            return <span key={`text-${lineIndex}-${segmentIndex}`}>{segment}</span>;
          }
          return (
            <a
              key={`link-${lineIndex}-${segmentIndex}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              data-chat-link="true"
              className={`underline break-all ${linkClassName}`}
              onPointerDown={(event) => {
                event.stopPropagation();
              }}
              onPointerUp={(event) => {
                event.stopPropagation();
              }}
              onMouseDown={(event) => {
                event.stopPropagation();
              }}
              onMouseUp={(event) => {
                event.stopPropagation();
              }}
              onTouchStart={(event) => {
                event.stopPropagation();
              }}
              onTouchEnd={(event) => {
                event.stopPropagation();
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onLinkClick?.(href, segment);
              }}
            >
              {segment}
            </a>
          );
        })}
        {lineIndex < lines.length - 1 ? <br /> : null}
      </span>
    );
  });
}

function normalizeReplyPreviewText(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function MessageBubbleComponent({
  item,
  mine,
  myReadReceiptsEnabled = true,
  peerReadReceiptsEnabled = true,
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
  onJumpToReply,
  onLinkClick,
}) {
  const reactions = Array.isArray(item.reactions) ? item.reactions : [];
  const myReaction = reactions.find((reaction) => reaction.reactedByMe);
  const showBlueTicks = Boolean(
    myReadReceiptsEnabled
    && peerReadReceiptsEnabled
    && item.readAt,
  );
  const linkClassName = 'text-blue-600 dark:text-blue-400';
  const replyPreview = normalizeReplyPreviewText(
    item.replyTo?.content || item.replyTo?.previewText || '',
  ) || 'Attachment';

  return (
    <div className={`min-w-0 max-w-[82%] sm:max-w-[62%] w-fit ${mine ? 'items-end ml-auto' : 'items-start mr-auto'} flex flex-col ${reactions.length ? 'pb-7' : ''}`}>
      <div className="relative w-full min-w-0 max-w-full overflow-hidden">
        <div
          className={`relative w-full min-w-[86px] max-w-full overflow-hidden px-3.5 sm:px-4 pt-2.5 pb-2.5 rounded-[22px] text-sm leading-relaxed touch-manipulation ${
            mine
              ? 'text-white rounded-br-md'
              : `bg-white dark:bg-card ${textHeading} rounded-bl-md border border-[#EEE2D7] dark:border-elevated`
          }`}
          style={mine ? { ...protectedBubbleStyle, background: primaryGradient } : protectedBubbleStyle}
          onPointerDown={(event) => {
            if (event.target?.closest?.('[data-chat-link="true"], [data-chat-reply-quote="true"]')) return;
            onPointerDown(item, event);
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onContextMenu={(event) => {
            if (event.target?.closest?.('[data-chat-link="true"], [data-chat-reply-quote="true"]')) return;
            event.preventDefault();
            onPointerDown(item, event, { immediate: true });
          }}
        >
          {item.replyTo ? (
            <button
              type="button"
              data-chat-reply-quote="true"
              onClick={(event) => {
                event.stopPropagation();
                const targetId = item.replyTo?.id || item.replyToMessageId;
                if (targetId) onJumpToReply?.(targetId);
              }}
              onPointerDown={(event) => {
                event.stopPropagation();
              }}
              className={`mb-2 w-full min-w-0 max-w-full overflow-hidden rounded-xl px-2.5 py-1.5 border-l-[3px] text-left ${
                mine
                  ? 'bg-white/15 text-white/90 border-l-[#E8D5A3]'
                  : 'bg-[#F8F1E8] dark:bg-muted text-[#6B7280] dark:text-muted-foreground border-l-[#6B1428] dark:border-l-[#C4A052]'
              }`}
            >
              <p className={`text-[11px] font-semibold mb-0.5 ${mine ? 'text-[#E8D5A3]' : textBrand}`}>
                Reply
              </p>
              <p
                className="text-[12px] leading-snug break-words"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                }}
              >
                {replyPreview}
              </p>
            </button>
          ) : null}

          {item.deletedAt ? (
            <p className={`${mine ? 'text-white/80' : 'text-[#6B7280] dark:text-muted-foreground'} italic`}>
              This message was deleted
            </p>
          ) : item.content ? (
            <p
              className="whitespace-pre-wrap break-words"
              style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
            >
              {renderMessageContentWithLinks(item.content, linkClassName, onLinkClick)}
            </p>
          ) : item.attachments?.length ? null : (
            <p className={`${mine ? 'text-white/70' : 'text-[#9CA3AF] dark:text-muted-foreground'} italic`}>
              Message unavailable
            </p>
          )}

          {item.attachments?.length > 0 && !item.deletedAt ? (
            <div className="mt-2 space-y-1 min-w-0">
              {item.attachments.map((attachment) => (
                <button
                  key={attachment.id}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenAttachment?.(attachment);
                  }}
                  className={`block w-full max-w-full text-left text-xs underline truncate ${mine ? 'text-[#E8D5A3]' : textBrand}`}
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

function areMessageBubblePropsEqual(prev, next) {
  return (
    prev.item === next.item
    && prev.mine === next.mine
    && prev.myReadReceiptsEnabled === next.myReadReceiptsEnabled
    && prev.peerReadReceiptsEnabled === next.peerReadReceiptsEnabled
    && prev.formatTime === next.formatTime
    && prev.textHeading === next.textHeading
    && prev.textBrand === next.textBrand
    && prev.protectedBubbleStyle === next.protectedBubbleStyle
    && prev.primaryGradient === next.primaryGradient
    && prev.onLinkClick === next.onLinkClick
  );
}

export const MessageBubble = memo(MessageBubbleComponent, areMessageBubblePropsEqual);
