import { Link } from 'react-router';
import { SITE_NAME, SITE_URL, absoluteUrl } from '../../config/seo';

const brandMaroon = '#6B1428';
const brandCream = '#F7F3EE';
const fontDisplay = "'Fraunces', Georgia, serif";
const fontBody = "'Source Sans 3', system-ui, sans-serif";

function SeoPageShell({ children }) {
  return (
    <div className="min-h-[100dvh]" style={{ backgroundColor: brandCream, fontFamily: fontBody }}>
      <header className="border-b bg-white/90 sticky top-0 z-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/welcome" className="font-bold text-[#4A0D1C]" style={{ fontFamily: fontDisplay }}>
            {SITE_NAME}
          </Link>
          <Link to="/signup" className="rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: brandMaroon }}>
            Sign up free
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">{children}</main>
    </div>
  );
}

export function AboutPage() {
  return (
    <SeoPageShell>
      <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
        About Wani Connect
      </h1>
      <p className="text-lg text-[#5C4033] mb-6 leading-relaxed">
        <strong>Wani Connect</strong> ({SITE_URL.replace('https://', '')}) is the matrimonial platform built for the
        {' '}<strong>Ladshakhiya Wani community</strong> in Maharashtra and Wani families across India. We are not a
        dating app — Wani Connect exists solely for marriage-minded introductions with family involvement, privacy
        controls, and kundali compatibility tools.
      </p>
      <section className="mb-6">
        <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>Our mission</h2>
        <p className="text-[#5C4033] leading-relaxed">
          To give every Wani family equal, dignified access to matrimonial search — without pay-to-boost ranking,
          without selling contact details, and with verification that helps families trust who they meet.
        </p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>What makes Wani Connect different</h2>
        <ul className="list-disc pl-5 space-y-2 text-[#5C4033]">
          <li>Matrimony-only purpose — no casual dating features</li>
          <li>Built for Ladshakhiya Wani biodata fields: gotra, kuldevi, manglik, kundali</li>
          <li>Family managers can help while candidates stay in control</li>
          <li>Chat opens only after mutual interest</li>
          <li>Available on the web and Android (Google Play)</li>
        </ul>
      </section>
      <section className="mb-8">
        <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>Brand identity</h2>
        <p className="text-[#5C4033] leading-relaxed">
          You may see us written as <strong>Wani Connect</strong>, <strong>WaniConnect</strong>, or{' '}
          <strong>वाणी Connect</strong>. Our official website is always{' '}
          <a href={SITE_URL} className="underline text-[#6B1428]">{SITE_URL}</a>.
        </p>
      </section>
      <SeoRelatedLinks />
    </SeoPageShell>
  );
}

export function ContactPage() {
  return (
    <SeoPageShell>
      <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
        Contact Wani Connect
      </h1>
      <p className="text-lg text-[#5C4033] mb-6 leading-relaxed">
        Need help with your Wani matrimony profile, verification, or account? Wani Connect support is available for
        candidates and families using waniconnect.com.
      </p>
      <section className="rounded-2xl border border-[#E8DDD4] bg-white p-6 mb-6">
        <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>Support</h2>
        <p className="text-[#5C4033] mb-3">
          Logged-in members: open <strong>Settings → Support</strong> in the app to send feedback or report an issue.
        </p>
        <p className="text-[#5C4033]">
          Email:{' '}
          <a href="mailto:support@waniconnect.com" className="underline text-[#6B1428] font-semibold">
            support@waniconnect.com
          </a>
        </p>
      </section>
      <section className="mb-8">
        <h2 className="text-xl font-bold mb-2" style={{ color: brandMaroon }}>Community & partnerships</h2>
        <p className="text-[#5C4033] leading-relaxed">
          Ladshakhiya Wani community organizations interested in Wani Connect can reach us at{' '}
          <a href="mailto:community@waniconnect.com" className="underline text-[#6B1428]">
            community@waniconnect.com
          </a>.
        </p>
      </section>
      <SeoRelatedLinks />
    </SeoPageShell>
  );
}

/** Shared internal links for topical authority graph */
export function SeoRelatedLinks() {
  const links = [
    { to: '/wani-matrimony', label: 'Wani matrimony' },
    { to: '/ladshakhiya-wani-matrimony', label: 'Ladshakhiya Wani matrimony' },
    { to: '/wani-vivah', label: 'Wani vivah' },
    { to: '/wani-marriage', label: 'Wani marriage' },
    { to: '/wani-community', label: 'Wani community' },
    { to: '/sanskruti-parampara', label: 'Wani sanskruti & parampara' },
    { to: '/guides/create-biodata', label: 'Matrimonial biodata guide' },
    { to: '/about', label: 'About Wani Connect' },
    { to: '/contact', label: 'Contact' },
  ];
  return (
    <nav className="mt-8 pt-6 border-t border-[#E8DDD4] text-sm text-[#8B7355] flex flex-wrap gap-x-4 gap-y-2">
      {links.map(({ to, label }) => (
        <Link key={to} to={to} className="underline">{label}</Link>
      ))}
    </nav>
  );
}

export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}
