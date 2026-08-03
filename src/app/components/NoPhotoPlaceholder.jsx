import { User } from 'lucide-react';

/**
 * Neutral placeholder when a profile has no photo.
 * Does not use any stock/fallback portrait image.
 * Callers must pass explicit size classes (e.g. w-7 h-7) — do not default to w-full/h-full
 * or Tailwind conflicts can stretch the avatar across the chat row.
 */
export function NoPhotoPlaceholder({
  className = '',
  label = 'No photo',
  showLabel = true,
  rounded = false,
  iconClassName = 'w-10 h-10',
}) {
  return (
    <div
      className={`inline-flex flex-col items-center justify-center bg-[#F3F4F6] text-[#9CA3AF] ${
        rounded ? 'rounded-full' : ''
      } ${className}`}
    >
      <User className={`${iconClassName} flex-shrink-0`} strokeWidth={1.5} />
      {showLabel ? (
        <p className="mt-2 text-xs font-medium text-center px-3">{label}</p>
      ) : null}
    </div>
  );
}
