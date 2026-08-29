import { Link } from 'react-router';
import { Helmet } from 'react-helmet-async';
import { faqJsonLd, SEO_LANDING_PAGES } from './seoLandingContent';
import { absoluteUrl, SITE_NAME } from '../../config/seo';

const brandMaroon = '#6B1428';
const brandCream = '#F7F3EE';
const brandInk = '#2D1810';
const fontDisplay = "'Fraunces', 'Noto Serif Devanagari', Georgia, serif";
const fontBody = "'Source Sans 3', 'Noto Sans Devanagari', system-ui, sans-serif";

/**
 * Public SEO landing page template — keyword-rich, indexable content.
 */
export function KeywordLandingPage({ content }) {
  const canonical = absoluteUrl(`/${content.slug}`);
  const faqSchema = faqJsonLd(content.faqs, canonical);

  return (
    <div
      className="min-h-[100dvh] text-[#2D1810]"
      style={{ backgroundColor: brandCream, fontFamily: fontBody }}
    >
      {faqSchema ? (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        </Helmet>
      ) : null}

      <header
        className="border-b border-[#E8DDD4]/80 bg-white/90 backdrop-blur-md sticky top-0 z-10"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/welcome" className="font-bold text-[#4A0D1C]" style={{ fontFamily: fontDisplay }}>
            {SITE_NAME}
          </Link>
          <Link
            to="/signup"
            className="rounded-full px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: brandMaroon }}
          >
            Sign up free
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 4rem)' }}>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#8B7355] mb-2">{content.eyebrow}</p>
        <h1
          className="text-3xl sm:text-4xl font-bold leading-tight mb-4"
          style={{ fontFamily: fontDisplay, color: brandInk }}
        >
          {content.h1}
        </h1>
        <p className="text-lg leading-relaxed text-[#5C4033] mb-8">{content.intro}</p>

        {content.sections?.map((section) => (
          <section key={section.title} className="mb-8">
            <h2 className="text-xl font-bold mb-2" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
              {section.title}
            </h2>
            <p className="text-[16px] leading-relaxed text-[#5C4033]">{section.body}</p>
          </section>
        ))}

        {content.faqs?.length ? (
          <section className="mt-10 rounded-2xl border border-[#E8DDD4] bg-white p-6">
            <h2 className="text-xl font-bold mb-4" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
              Frequently asked questions
            </h2>
            <dl className="space-y-4">
              {content.faqs.map(({ q, a }) => (
                <div key={q}>
                  <dt className="font-semibold text-[#2D1810]">{q}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-[#5C4033]">{a}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <section className="mt-10 rounded-2xl p-6 text-center text-white" style={{ backgroundColor: brandMaroon }}>
          <h2 className="text-xl font-bold mb-2" style={{ fontFamily: fontDisplay }}>
            Ready to find your match?
          </h2>
          <p className="mb-4 text-white/90">Join Wani Connect — Ladshakhiya Wani matrimony with privacy and dignity.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/signup"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-white px-6 font-bold text-[#6B1428]"
            >
              Create free account
            </Link>
            <Link
              to="/welcome"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-white/60 px-6 font-semibold"
            >
              Learn more
            </Link>
          </div>
        </section>

        <nav className="mt-10 text-sm text-[#8B7355] flex flex-wrap gap-x-4 gap-y-2">
          <Link to="/wani-matrimony" className="underline">Wani matrimony</Link>
          <Link to="/ladshakhiya-wani-matrimony" className="underline">Ladshakhiya Wani matrimony</Link>
          <Link to="/wani-vivah" className="underline">Wani vivah</Link>
          <Link to="/wani-marriage" className="underline">Wani marriage</Link>
          <Link to="/wani-community" className="underline">Wani community</Link>
          <Link to="/sanskruti-parampara" className="underline">Sanskruti parampara</Link>
          <Link to="/ladshakhiya-wani-vivah" className="underline">लाडशाखीय वाणी विवाह</Link>
          <Link to="/guides/create-biodata" className="underline">Biodata guide</Link>
          <Link to="/about" className="underline">About</Link>
          <Link to="/contact" className="underline">Contact</Link>
          <Link to="/plans" className="underline">Plans</Link>
          <Link to="/privacy" className="underline">Privacy</Link>
        </nav>
      </main>
    </div>
  );
}

export function WaniMatrimonyPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['wani-matrimony']} />;
}

export function LadshakhiyaWaniMatrimonyPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['ladshakhiya-wani-matrimony']} />;
}

export function SanskrutiParamparaPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['sanskruti-parampara']} />;
}

export function LadshakhiyaWaniVivahPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['ladshakhiya-wani-vivah']} />;
}

export function WaniVivahPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['wani-vivah']} />;
}

export function WaniMarriagePage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['wani-marriage']} />;
}

export function WaniCommunityPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['wani-community']} />;
}

export function WaniMatrimonyBiodataPage() {
  return <KeywordLandingPage content={SEO_LANDING_PAGES['wani-matrimony-biodata']} />;
}
