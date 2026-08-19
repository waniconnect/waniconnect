import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router';
import { trackSignupEvent } from '../../services/signupAnalytics';

export function JoinReferralRedirect() {
  const { slug = '' } = useParams();
  const safeSlug = String(slug || '').trim();
  const target = safeSlug ? `/signup?ref=${encodeURIComponent(safeSlug)}` : '/signup';

  useEffect(() => {
    if (!safeSlug) return;
    trackSignupEvent('referral_slug_detected', {
      referralSlug: safeSlug,
      channel: 'join_redirect',
    });
  }, [safeSlug]);

  return <Navigate to={target} replace />;
}
