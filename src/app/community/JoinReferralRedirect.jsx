import { Navigate, useParams } from 'react-router';

export function JoinReferralRedirect() {
  const { slug = '' } = useParams();
  const safeSlug = String(slug || '').trim();
  const target = safeSlug ? `/signup?ref=${encodeURIComponent(safeSlug)}` : '/signup';
  return <Navigate to={target} replace />;
}
