import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { BadgeCheck, Briefcase, Heart, MapPin } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { getSharedProfile } from '../../services/shareProfileService';
import { ProfileCareerEducationCard } from './ProfileCareerEducationCard';
import { ProfileFamilyCard } from './ProfileFamilyCard';
import { PROFILE_SECTION_TITLE_CLASS } from './profileTypography';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const PAGE_BG = 'bg-[#F7F3EE] dark:bg-background';

/**
 * Public 7-day share preview — ProfileView compact structure, limited sections:
 * primary photo · identity · Know {firstName} · Career & Education · Family.
 */
export function ShareProfile() {
  const { slug, code } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError('');
        if (!slug || !code) {
          setError('Invalid profile link.');
          return;
        }
        const payload = await getSharedProfile(slug, code);
        if (!cancelled) setData(payload);
      } catch (err) {
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Shared profile is unavailable.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, code]);

  const profile = data?.profile || null;
  const firstName = data?.firstName
    || String(data?.fullName || '').split(/\s+/)[0]
    || null;

  const workLine = useMemo(() => {
    const parts = [data?.occupationTitle, data?.companyName].filter(Boolean);
    return parts.join(' · ') || null;
  }, [data?.occupationTitle, data?.companyName]);

  if (loading) {
    return (
      <div className={`min-h-[100dvh] ${PAGE_BG} flex items-center justify-center px-4`}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 border-4 border-[#6B1428] border-t-transparent rounded-full animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm text-[#7A5C20] dark:text-muted-foreground">Loading shared profile…</p>
        </div>
      </div>
    );
  }

  if (error || !data || !profile) {
    return (
      <div className={`min-h-[100dvh] ${PAGE_BG} flex items-center justify-center px-4`}>
        <div className="w-full max-w-md rounded-[28px] border border-[#E8DDD4] dark:border-border bg-white dark:bg-card p-6 shadow-[0_8px_24px_rgba(74,13,28,0.08)] text-center">
          <p className="text-[#EF4444] font-semibold mb-2">{error || 'Shared profile not found.'}</p>
          <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
            This shared link may have expired or the profile is unavailable.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full min-h-[48px] rounded-2xl text-white text-sm font-semibold"
            style={{ background: PRIMARY_BTN }}
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-[100dvh] ${PAGE_BG}`}>
      <header className="sticky top-0 z-30 border-b border-[#E8DDD4] dark:border-border bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur-md px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: PRIMARY_BTN }}
            >
              <Heart className="w-4 h-4 text-white fill-white" aria-hidden="true" />
            </div>
            <h1 className="text-[#4A0D1C] dark:text-foreground font-semibold truncate">Wani Connect</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="min-h-[40px] px-3 rounded-full border border-[#E8DDD4] dark:border-border text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors"
          >
            Sign In
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto pb-[max(2rem,env(safe-area-inset-bottom))]">
        {/* Primary photo — ProfileView hero proportions */}
        <div className="relative" style={{ aspectRatio: '3 / 3.85' }}>
          {data.photoUrl ? (
            <ImageWithFallback
              src={data.photoUrl}
              alt={data.fullName}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" iconClassName="w-14 h-14" />
          )}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 via-black/20 to-transparent pointer-events-none" />
        </div>

        {/* Overlapping sheet — same chrome as ProfileView */}
        <div
          data-profile-story-shell="sheet"
          className="relative z-[1] -mt-10 mx-0 rounded-t-[28px] rounded-b-[28px] bg-white dark:bg-card shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-8 flex flex-col divide-y divide-[#E8DDD4]/80 dark:divide-border"
        >
          <div className="pb-4 flex flex-col gap-2.5" data-profile-story-shell="identity-header">
            <div className="inline-flex items-center gap-1.5 max-w-full min-w-0">
              <SingleLineFitText
                as="h2"
                className={`min-w-0 ${PROFILE_SECTION_TITLE_CLASS}`}
                minFontPx={14}
              >
                {data.fullName}
                {data.age != null ? (
                  <>
                    {', '}
                    <span className="tabular-nums">{data.age}</span>
                  </>
                ) : null}
              </SingleLineFitText>
              {data.verified ? (
                <span className="flex-shrink-0 self-center" aria-label="Verified">
                  <BadgeCheck
                    className="w-[1.35em] h-[1.35em] text-white fill-[#22C55E]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </span>
              ) : null}
            </div>

            {workLine ? (
              <p className="text-[14px] text-muted-foreground leading-snug flex items-center gap-1.5 min-w-0">
                <Briefcase className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
                <span className="truncate text-foreground font-medium">{workLine}</span>
              </p>
            ) : null}

            {data.location ? (
              <p className="text-[14px] text-muted-foreground leading-snug flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden="true" />
                <span className="truncate">{data.location}</span>
              </p>
            ) : null}

            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              Limited preview via a 7-day share link
              {firstName ? ` for ${firstName}` : ''}. Sign in for the full profile.
            </p>
          </div>

          <ProfileCareerEducationCard
            flush
            profile={profile}
            isOwnProfile={false}
            showAstroLink={false}
          />

          <ProfileFamilyCard
            flush
            profile={profile}
            isOwnProfile={false}
          />

          <div className="pt-5 !border-t-0">
            <div className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4">
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                Create a free account to see the complete profile, send interest, and chat.
              </p>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="w-full min-h-[48px] rounded-2xl text-white text-sm font-semibold"
                style={{ background: PRIMARY_BTN }}
              >
                Create Account to View More
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full min-h-[44px] mt-2 rounded-2xl text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
              >
                Already have an account? Sign in
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
