import { useEffect } from 'react';
import { PLAY_STORE_URL } from '../../config/playStore';

/** SPA fallback when nginx redirect is unavailable (dev / misconfigured host). */
export function DownloadAppRedirect() {
  useEffect(() => {
    window.location.replace(PLAY_STORE_URL);
  }, []);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#F7F3EE] px-4 text-center text-sm text-[#5C4033]">
      Redirecting to Google Play…
    </div>
  );
}
