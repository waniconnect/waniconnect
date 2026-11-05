import { Camera } from 'lucide-react';

const PHOTOS_PATH = '/profile/me/edit?step=2&tab=photos';

/**
 * Hard lock face for Discover / Profile View when free photo-less browse quota is used.
 */
export function PhotoBrowseLockCard({
  photoAccess,
  onAddPhoto,
  className = '',
  compact = false,
}) {
  const copy = photoAccess?.copy;
  const title = copy?.title || 'Add a profile photo to continue';
  const body = copy?.body
    || 'You\'ve browsed a few profiles. Add at least one clear photo to keep discovering matches.';

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center rounded-[26px] border border-[#E8C9A0]/80 bg-[linear-gradient(165deg,#FFF8F0_0%,#F8ECEF_55%,#F3E4D7_100%)] px-6 py-8 text-center shadow-[0_18px_40px_rgba(74,13,28,0.08)] dark:border-border dark:bg-card ${className}`}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6B1428]/10 text-[#6B1428] dark:bg-[#E8D5A3]/15 dark:text-[#E8D5A3]">
        <Camera className="h-7 w-7" />
      </div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7229]">
        Browse locked
      </p>
      <h2 className={`mt-2 font-serif font-bold tracking-tight text-[#4A0D1C] dark:text-foreground ${compact ? 'text-xl' : 'text-2xl'}`}>
        {title}
      </h2>
      <p className={`mt-3 max-w-md leading-relaxed text-[#7A5C20] dark:text-muted-foreground ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
        {body}
      </p>
      <button
        type="button"
        onClick={onAddPhoto}
        className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#6B1428] px-6 text-sm font-semibold text-white"
      >
        Add photo
      </button>
    </div>
  );
}

export const PHOTO_BROWSE_EDIT_PATH = PHOTOS_PATH;
