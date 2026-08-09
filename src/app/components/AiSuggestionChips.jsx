import { Sparkles } from 'lucide-react';

/**
 * Compact suggestion chips for AI icebreakers / tips.
 */
export function AiSuggestionChips({
  label = null,
  suggestions = [],
  onSelect,
  loading = false,
  disabled = false,
  className = '',
}) {
  const items = (suggestions || []).map((s) => String(s || '').trim()).filter(Boolean);
  if (!loading && items.length === 0) return null;

  return (
    <div className={`w-full ${className}`.trim()}>
      {label ? (
        <p className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8A7568] dark:text-muted-foreground">
          <Sparkles className="h-3 w-3 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden />
          {label}
        </p>
      ) : null}
      {loading ? (
        <div className="flex flex-wrap justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-9 w-[42%] max-w-[180px] animate-pulse rounded-full bg-[#E8DDD4]/80 dark:bg-muted"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((text) => (
            <button
              key={text}
              type="button"
              disabled={disabled}
              onClick={() => onSelect?.(text)}
              className="w-full rounded-2xl border border-[#E8DDD4] bg-white px-3.5 py-2.5 text-left text-[13px] leading-snug text-[#1A1A1A] shadow-sm transition-colors hover:border-[#6B1428]/45 hover:bg-[#FDF8F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] disabled:opacity-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
