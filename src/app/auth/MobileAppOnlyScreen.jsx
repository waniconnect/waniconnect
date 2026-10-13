import { useNavigate } from 'react-router';
import { Smartphone, Share, MoreVertical, Home, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { useDismissBootSplash } from '../utils/dismissBootSplash';
import { GooglePlayIcon } from '../components/GooglePlayIcon';
import { DOWNLOAD_APP_PATH } from '../../config/playStore';

const brandMaroon = '#6B1428';
const brandMaroonDeep = '#3D0F1A';
const brandGold = '#C4A052';
const brandLogo = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

const COPY = {
  'sign-in': {
    title: 'Sign in on your phone',
    body: 'For privacy and the best experience, Wani Connect is available on Android and iPhone only. Open the site on your phone to sign in.',
  },
  'post-signup': {
    title: 'Your account is ready',
    body: 'For privacy and the best experience, continue on Android or iPhone. Install Wani Connect on your phone, then sign in with the same email or WhatsApp number.',
  },
  app: {
    title: 'Continue on your phone',
    body: 'Matching, chat, and profile tools are built for Android and iPhone. Use your phone for the safest and smoothest experience.',
  },
};

function Step({ number, children }) {
  return (
    <li className="flex gap-3 text-left">
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
        style={{ background: brandMaroon }}
      >
        {number}
      </span>
      <span className="text-sm leading-relaxed text-[#4A3728] pt-0.5">{children}</span>
    </li>
  );
}

/**
 * Full-screen gate shown on desktop / non-phone browsers.
 * @param {'sign-in' | 'post-signup' | 'app'} variant
 */
export function MobileAppOnlyScreen({ variant = 'app' }) {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuthContext();
  useDismissBootSplash();
  const copy = COPY[variant] || COPY.app;

  return (
    <div
      className="min-h-[100dvh] flex flex-col items-center justify-center px-5 py-10"
      style={{
        background: `linear-gradient(180deg, #FDF8F3 0%, #F7F0E8 100%)`,
        colorScheme: 'light',
      }}
    >
      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center text-center mb-8">
          <img
            src={brandLogo}
            alt=""
            className="h-20 w-20 object-contain mb-4"
            decoding="async"
          />
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ background: `linear-gradient(135deg, ${brandMaroonDeep}, ${brandMaroon})` }}
          >
            <Smartphone className="h-7 w-7 text-white" aria-hidden />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A] tracking-tight">
            {copy.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B5344] max-w-md">
            {copy.body}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8DDD4] bg-white p-5 sm:p-6 shadow-[0_8px_30px_rgba(74,13,28,0.06)] space-y-6">
          <div className="flex items-start gap-3 rounded-xl bg-[#FDF8F3] border border-[#F0E6DC] px-3.5 py-3">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" style={{ color: brandMaroon }} />
            <p className="text-sm text-[#4A3728] leading-relaxed text-left">
              Your matches, chats, and documents stay safer in a phone-first app experience.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A7B6A] mb-3">
              Android
            </h2>
            <a
              href={DOWNLOAD_APP_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: `linear-gradient(135deg, ${brandMaroonDeep}, ${brandMaroon})` }}
            >
              <GooglePlayIcon className="h-5 w-5 shrink-0" />
              Download App
            </a>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#9A7B6A]">
              Or install from Chrome
            </p>
            <ol className="space-y-3">
              <Step number={1}>
                On your Android phone, open <strong>waniconnect.com</strong> in Chrome.
              </Step>
              <Step number={2}>
                Tap <MoreVertical className="inline w-3.5 h-3.5 -mt-0.5" /> then{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </Step>
              <Step number={3}>
                Open the app from your home screen and sign in.
              </Step>
            </ol>
          </div>

          <div className="border-t border-[#F0E6DC] pt-5">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A7B6A] mb-3">
              iPhone (Safari)
            </h2>
            <ol className="space-y-3">
              <Step number={1}>
                On your iPhone, open <strong>waniconnect.com</strong> in Safari.
              </Step>
              <Step number={2}>
                Tap <Share className="inline w-3.5 h-3.5 -mt-0.5" /> then{' '}
                <strong>Add to Home Screen</strong>.
              </Step>
              <Step number={3}>
                Open the app from your home screen and sign in.
              </Step>
            </ol>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => navigate('/welcome')}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: `linear-gradient(135deg, ${brandMaroonDeep}, ${brandMaroon})` }}
          >
            <Home className="w-4 h-4" />
            Back to website
          </button>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/welcome', { replace: true });
              }}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold border border-[#E8DDD4] bg-white text-[#6B5344] hover:bg-[#FDF8F3]"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold border border-[#E8DDD4] bg-white text-[#6B5344] hover:bg-[#FDF8F3]"
            >
              <ArrowLeft className="w-4 h-4" />
              Go back
            </button>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[#9A7B6A]">
          Desktop is for learning about Wani Connect
          {variant === 'post-signup' ? ' and creating your account' : ''}.
          {' '}The full experience lives on{' '}
          <span style={{ color: brandGold }} className="font-semibold">Android</span>
          {' '}and{' '}
          <span style={{ color: brandGold }} className="font-semibold">iPhone</span>.
        </p>
      </div>
    </div>
  );
}
