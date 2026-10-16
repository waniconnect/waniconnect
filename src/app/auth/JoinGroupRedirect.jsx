import { useEffect } from 'react';
import { WHATSAPP_GROUP_URL } from '../../config/whatsappGroup';

/** SPA fallback when nginx redirect is unavailable (dev / misconfigured host). */
export function JoinGroupRedirect() {
  useEffect(() => {
    window.location.replace(WHATSAPP_GROUP_URL);
  }, []);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#F7F3EE] px-4 text-center text-sm text-[#5C4033]">
      Redirecting to WhatsApp…
    </div>
  );
}
