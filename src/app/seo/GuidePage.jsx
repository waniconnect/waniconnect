import { Link } from 'react-router';
import { SEO_GUIDES } from './seoLandingContent';
import { SITE_NAME } from '../../config/seo';

const brandMaroon = '#6B1428';
const brandCream = '#F7F3EE';
const fontDisplay = "'Fraunces', Georgia, serif";
const fontBody = "'Source Sans 3', system-ui, sans-serif";

export function GuidePage({ guideKey }) {
  const content = SEO_GUIDES[guideKey];
  if (!content) return null;

  return (
    <div className="min-h-[100dvh]" style={{ backgroundColor: brandCream, fontFamily: fontBody }}>
      <header className="border-b bg-white/90 sticky top-0 z-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Link to="/welcome" className="font-bold text-[#4A0D1C]" style={{ fontFamily: fontDisplay }}>
            ← {SITE_NAME}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
          {content.h1}
        </h1>
        <p className="text-lg text-[#5C4033] mb-8">{content.intro}</p>
        {content.sections?.map((s) => (
          <section key={s.title} className="mb-6">
            <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>{s.title}</h2>
            <p className="text-[#5C4033] leading-relaxed">{s.body}</p>
          </section>
        ))}
        <Link to="/signup" className="inline-block mt-6 rounded-full px-6 py-3 font-bold text-white" style={{ backgroundColor: brandMaroon }}>
          Start on Wani Connect
        </Link>
        <p className="mt-8 text-sm">
          <Link to="/welcome" className="underline text-[#8B7355]">← Back to Wani Connect</Link>
        </p>
      </main>
    </div>
  );
}

export function KundaliGuidePage() {
  return <GuidePage guideKey="kundali-matching" />;
}

export function BiodataGuidePage() {
  return <GuidePage guideKey="create-biodata" />;
}

export function TraditionsGuidePage() {
  return <GuidePage guideKey="wani-marriage-traditions" />;
}

export function ProfileTipsGuidePage() {
  return <GuidePage guideKey="matrimonial-profile-tips" />;
}

export function PrivacyGuidePage() {
  return <GuidePage guideKey="privacy-and-verification" />;
}
