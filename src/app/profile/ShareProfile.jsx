import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Heart, MapPin, User, GraduationCap, Briefcase, Sparkles } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { getSharedProfile } from '../../services/shareProfileService';

export function ShareProfile() {
  const { slug, code } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);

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
        const data = await getSharedProfile(slug, code);
        if (!cancelled) {
          setProfile(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Shared profile is unavailable.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, code]);

  const facts = useMemo(() => {
    if (!profile) {
      return [];
    }

    return [
      { icon: User, label: 'Basic', value: [profile.age ? `${profile.age} yrs` : null, profile.gender].filter(Boolean).join(' • ') },
      { icon: MapPin, label: 'Location', value: profile.location },
      { icon: Briefcase, label: 'Occupation', value: profile.occupation },
      { icon: GraduationCap, label: 'Education', value: profile.education },
    ].filter((item) => item.value);
  }, [profile]);

  if (loading) {
    return (
      <div className='min-h-screen bg-[#F8F9FB] flex items-center justify-center px-4'>
        <div className='flex flex-col items-center gap-3'>
          <div className='w-10 h-10 border-4 border-[#6C5CE7] border-t-transparent rounded-full animate-spin' />
          <p className='text-sm text-[#6B7280]'>Loading shared profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className='min-h-screen bg-[#F8F9FB] flex items-center justify-center px-4'>
        <div className='bg-white w-full max-w-md rounded-2xl p-6 shadow-[0px_8px_24px_rgba(0,0,0,0.08)] text-center'>
          <p className='text-[#EF4444] font-semibold mb-2'>{error || 'Shared profile not found.'}</p>
          <p className='text-sm text-[#6B7280] mb-4'>This shared link may have expired or the profile is unavailable.</p>
          <button
            onClick={() => navigate('/login')}
            className='w-full py-2.5 rounded-xl bg-[#6C5CE7] text-white text-sm font-medium hover:bg-[#5b4bd4] transition-colors'
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-[#F8F9FB]'>
      <header className='bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-4'>
        <div className='max-w-4xl mx-auto flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <div className='w-8 h-8 rounded-lg bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center'>
              <Heart className='w-4 h-4 text-white fill-white' />
            </div>
            <h1 className='text-[#1A1A1A] font-semibold'>Wani Connect</h1>
          </div>
          <button
            onClick={() => navigate('/login')}
            className='px-3 py-1.5 text-sm rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F8F9FB] transition-colors'
          >
            Sign In
          </button>
        </div>
      </header>

      <main className='max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8'>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
          <div className='bg-white rounded-2xl overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
            <div className='relative' style={{ aspectRatio: '3/4' }}>
              {profile.photoUrl ? (
                <ImageWithFallback
                  src={profile.photoUrl}
                  alt={profile.fullName}
                  className='w-full h-full object-cover'
                />
              ) : (
                <NoPhotoPlaceholder className='w-full h-full' iconClassName='w-14 h-14' />
              )}
              <div className='absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent' />
              <div className='absolute left-4 right-4 bottom-4'>
                <h2 className='text-white text-xl font-semibold'>
                  {[profile.firstName, profile.lastName].filter(Boolean).join(' ')
                    || profile.fullName}
                </h2>
                <p className='text-white/80 text-sm mt-1'>
                  {[profile.age ? `${profile.age} yrs` : null, profile.gender].filter(Boolean).join(' • ') || 'Basic profile'}
                </p>
              </div>
            </div>
          </div>

          <div className='flex flex-col gap-4'>
            <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
              <div className='flex items-center gap-2 mb-4'>
                <Sparkles className='w-4 h-4 text-[#6C5CE7]' />
                <h3 className='text-sm font-semibold text-[#1A1A1A]'>Basic Details</h3>
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                {facts.map((fact) => (
                  <div key={fact.label} className='p-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]'>
                    <div className='flex items-center gap-1.5 mb-1'>
                      <fact.icon className='w-3.5 h-3.5 text-[#6C5CE7]' />
                      <p className='text-xs text-[#6B7280]'>{fact.label}</p>
                    </div>
                    <p className='text-sm font-medium text-[#1A1A1A] leading-snug'>{fact.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
              <h3 className='text-sm font-semibold text-[#1A1A1A] mb-2'>About</h3>
              <p className='text-sm text-[#6B7280] leading-relaxed'>
                {profile.about || 'No introduction has been added yet.'}
              </p>

              {Array.isArray(profile.hobbies) && profile.hobbies.length > 0 && (
                <div className='mt-4'>
                  <p className='text-xs text-[#6B7280] uppercase tracking-wide mb-2'>Interests</p>
                  <div className='flex flex-wrap gap-2'>
                    {profile.hobbies.slice(0, 8).map((hobby) => (
                      <span key={hobby} className='bg-[#6C5CE715] text-[#6C5CE7] px-2.5 py-1 rounded-full text-xs font-medium'>
                        {hobby}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] border border-[#E5E7EB]'>
              <p className='text-sm text-[#6B7280] mb-3'>
                This is a limited public preview. Sign in to Wani Connect to view complete profile details and connect.
              </p>
              <button
                onClick={() => navigate('/signup')}
                className='w-full py-2.5 rounded-xl bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white text-sm font-medium hover:opacity-90 transition-opacity'
              >
                Create Account to View More
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
