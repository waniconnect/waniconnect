import { RefreshCw, WifiOff } from 'lucide-react';

export function CommunityEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  offline = false,
}) {
  const DisplayIcon = offline ? WifiOff : Icon;

  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-12 sm:py-16">
      {DisplayIcon ? (
        <span className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mb-3">
          <DisplayIcon className="w-6 h-6 text-muted-foreground" />
        </span>
      ) : null}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
