import { Link } from 'react-router';
import { SITE_NAME } from '../../config/seo';
import { SeoRelatedLinks } from './AboutContactPages';

const brandMaroon = '#6B1428';
const brandCream = '#F7F3EE';
const fontDisplay = "'Fraunces', Georgia, serif";

export function StoriesPage() {
  return (
    <div className="min-h-[100dvh]" style={{ backgroundColor: brandCream }}>
      <header className="border-b bg-white/90 sticky top-0 z-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Link to="/welcome" className="font-bold text-[#4A0D1C]" style={{ fontFamily: fontDisplay }}>
            ← {SITE_NAME}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
          Wani Connect Success Stories
        </h1>
        <p className="text-lg text-[#5C4033] mb-8">
          Families and candidates from the Ladshakhiya Wani community share how they found meaningful connections
          through Wani matrimony — with privacy, family involvement, and respect for sanskruti parampara.
        </p>
        <div className="rounded-2xl border border-[#E8DDD4] bg-white p-6 mb-6">
          <h2 className="font-bold text-lg mb-2">Share your story</h2>
          <p className="text-[#5C4033] mb-4">
            Found your match on Wani Connect? After you join, use Settings → Feedback to tell us your story.
            With permission, we feature stories here to inspire other Wani families.
          </p>
          <Link to="/signup" className="inline-block rounded-full px-6 py-3 font-bold text-white" style={{ backgroundColor: brandMaroon }}>
            Join Wani Connect
          </Link>
        </div>
        <p className="text-sm text-[#8B7355]">
          Wani Connect is matrimony-only — not a dating platform. Stories focus on marriage-minded journeys within the Wani community.
        </p>
        <SeoRelatedLinks />
      </main>
    </div>
  );
}
