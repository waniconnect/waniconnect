import { memo } from 'react';
import { SendHorizontal, X } from 'lucide-react';

function MessageComposerComponent({
  value,
  onChange,
  onSend,
  disabled,
  sending,
  placeholder,
  textHeading,
  replyTo,
  onClearReply,
  inputRef,
  onFocus,
}) {
  return (
    <footer
      data-chat-composer
      className="flex-shrink-0 bg-[#F7F3EE] dark:bg-background px-3 pt-2 sm:px-5 sm:pt-3"
    >
      {replyTo ? (
        <div className="mb-2 flex items-start justify-between gap-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] px-3 py-2 min-w-0">
          <div className="min-w-0 flex-1 overflow-hidden border-l-[3px] border-l-[#6B1428] dark:border-l-[#C4A052] pl-2.5">
            <p className={`text-[11px] font-semibold ${textHeading}`}>Replying to</p>
            <p
              className="text-xs text-[#6B7280] dark:text-muted-foreground break-words"
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                overflowWrap: 'anywhere',
              }}
            >
              {String(replyTo.content || replyTo.previewText || 'Attachment').replace(/\s+/g, ' ').trim()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClearReply}
            className="w-8 h-8 flex-shrink-0 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#6B7280] dark:text-muted-foreground"
            aria-label="Clear reply"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      <div className="flex items-end gap-2 sm:gap-3">
        <textarea
          ref={inputRef}
          rows={1}
          inputMode="text"
          enterKeyHint="send"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="sentences"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder={placeholder}
          disabled={disabled || sending}
          style={{ fontSize: 16, lineHeight: '22px', resize: 'none' }}
          className={`flex-1 max-h-28 min-h-[44px] py-2.5 rounded-full px-4 bg-white dark:bg-card border-0 outline-none overflow-hidden ${textHeading} placeholder-[#9CA3AF] dark:placeholder-muted-foreground disabled:opacity-60`}
        />

        <button
          type="button"
          onClick={onSend}
          disabled={disabled || sending || !value.trim()}
          className="mb-0.5 w-11 h-11 flex-shrink-0 rounded-full bg-[#6B1428] dark:bg-[#22C55E] text-white flex items-center justify-center disabled:opacity-40"
          aria-label="Send message"
        >
          <SendHorizontal className="w-5 h-5" />
        </button>
      </div>
    </footer>
  );
}

function areComposerPropsEqual(prev, next) {
  return (
    prev.value === next.value
    && prev.disabled === next.disabled
    && prev.sending === next.sending
    && prev.placeholder === next.placeholder
    && prev.textHeading === next.textHeading
    && prev.replyTo === next.replyTo
    && prev.inputRef === next.inputRef
  );
}

export const MessageComposer = memo(MessageComposerComponent, areComposerPropsEqual);
