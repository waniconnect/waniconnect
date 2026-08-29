/** Central SEO config — single source for meta, sitemap, and landing page content. */

export const SITE_URL = 'https://waniconnect.com';
export const SITE_NAME = 'Wani Connect';
export const SITE_NAME_ALT = 'WaniConnect';
export const SITE_LOCALE = 'en_IN';

export const DEFAULT_OG_IMAGE = `${SITE_URL}/brand-logo-mark.png`;

export const DEFAULT_SEO = {
  title: 'Wani Connect — Ladshakhiya Wani Matrimony | वाणी Connect',
  description:
    'Official matrimony platform for the Ladshakhiya Wani community. Find your life partner with privacy, kundali matching, family profiles, and WhatsApp verification. Not a dating app.',
  keywords:
    'Wani Connect, WaniConnect, waniconnect, Wani matrimony, Ladshakhiya Wani matrimony, Ladshakhiya Wani lagnam, Wani vivah, Wani shaadi, Sanskruti Parampara Wani, वाणी matrimony, वाणी Connect, Wani community marriage',
  ogType: 'website',
};

/** Paths that must not be indexed */
export const NOINDEX_PREFIXES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/verify-email',
  '/admin',
  '/staff',
  '/community/login',
  '/community/profiles',
  '/community/match',
  '/community/intros',
  '/community/follow-ups',
  '/community/whatsapp',
  '/community/settings',
  '/community/analytics',
  '/community/profile',
  '/join/',
  '/invite/',
  '/share/profile/',
  '/home',
  '/search',
  '/matches',
  '/chat',
  '/notifications',
  '/settings',
  '/profile',
  '/forbidden',
];

export function isNoindexPath(pathname) {
  if (!pathname || pathname === '/') return false;
  return NOINDEX_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

/** Indexable public routes for sitemap */
export const SITEMAP_PATHS = [
  { path: '/welcome', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.9' },
  { path: '/wani-matrimony', changefreq: 'weekly', priority: '0.95' },
  { path: '/ladshakhiya-wani-matrimony', changefreq: 'weekly', priority: '0.95' },
  { path: '/wani-vivah', changefreq: 'weekly', priority: '0.9' },
  { path: '/wani-marriage', changefreq: 'weekly', priority: '0.9' },
  { path: '/wani-community', changefreq: 'monthly', priority: '0.85' },
  { path: '/wani-matrimony-biodata', changefreq: 'monthly', priority: '0.85' },
  { path: '/sanskruti-parampara', changefreq: 'monthly', priority: '0.9' },
  { path: '/ladshakhiya-wani-vivah', changefreq: 'weekly', priority: '0.9' },
  { path: '/plans', changefreq: 'monthly', priority: '0.85' },
  { path: '/stories', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'yearly', priority: '0.5' },
  { path: '/guides/kundali-matching', changefreq: 'monthly', priority: '0.75' },
  { path: '/guides/create-biodata', changefreq: 'monthly', priority: '0.75' },
  { path: '/guides/wani-marriage-traditions', changefreq: 'monthly', priority: '0.75' },
  { path: '/guides/matrimonial-profile-tips', changefreq: 'monthly', priority: '0.7' },
  { path: '/guides/privacy-and-verification', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
  { path: '/usage', changefreq: 'yearly', priority: '0.4' },
];

export function absoluteUrl(path) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}

export function getSeoForPath(pathname) {
  const path = pathname.split('?')[0].replace(/\/$/, '') || '/';
  const normalized = path === '' ? '/' : path;

  if (isNoindexPath(normalized)) {
    return {
      title: SITE_NAME,
      description: DEFAULT_SEO.description,
      noindex: true,
      canonical: absoluteUrl(normalized === '/' ? '/welcome' : normalized),
    };
  }

  const known = PAGE_SEO[normalized];
  if (!known) {
    return {
      title: `Page not found — ${SITE_NAME}`,
      description: DEFAULT_SEO.description,
      noindex: true,
      canonical: absoluteUrl('/welcome'),
    };
  }

  if (normalized === '/') {
    return {
      ...PAGE_SEO['/welcome'],
      canonical: absoluteUrl('/welcome'),
    };
  }

  return known;
}

export const PAGE_SEO = {
  '/welcome': {
    title: 'Wani Connect — Ladshakhiya Wani Matrimony | वाणी Connect',
    description:
      'Matrimony for the Ladshakhiya Wani community — fair, private, and built for families. Create profiles, match with kundali compatibility, chat securely. Join Wani Connect today.',
    keywords:
      'Wani Connect, waniconnect, Wani matrimony, Ladshakhiya Wani, वाणी Connect, Wani community marriage, Wani shaadi',
    canonical: absoluteUrl('/welcome'),
    hreflang: [
      { lang: 'en-IN', href: absoluteUrl('/welcome') },
      { lang: 'mr-IN', href: absoluteUrl('/ladshakhiya-wani-vivah') },
      { lang: 'x-default', href: absoluteUrl('/welcome') },
    ],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: SITE_NAME,
        alternateName: ['WaniConnect', 'वाणी Connect', 'Wani Connect Matrimony'],
        url: SITE_URL,
        logo: DEFAULT_OG_IMAGE,
        description: DEFAULT_SEO.description,
        sameAs: [],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: ['en-IN', 'mr-IN'],
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
          logo: DEFAULT_OG_IMAGE,
        },
      },
    ],
  },
  '/plans': {
    title: 'Membership & Plans — Wani Connect Matrimony',
    description:
      'Transparent membership for Wani Connect — community-funded matrimony for Ladshakhiya Wani families. See how pricing supports privacy-first matchmaking.',
    keywords: 'Wani Connect plans, Wani matrimony membership, Ladshakhiya Wani matrimony pricing',
    canonical: absoluteUrl('/plans'),
  },
  '/privacy': {
    title: 'Privacy Policy — Wani Connect',
    description: 'How Wani Connect collects, uses, and protects personal data for Ladshakhiya Wani matrimony profiles.',
    canonical: absoluteUrl('/privacy'),
  },
  '/terms': {
    title: 'Terms of Service — Wani Connect',
    description: 'Consumer terms for using Wani Connect matrimony platform.',
    canonical: absoluteUrl('/terms'),
  },
  '/usage': {
    title: 'Usage Policy — Wani Connect',
    description: 'Acceptable use policy for Wani Connect matrimony community.',
    canonical: absoluteUrl('/usage'),
  },
  '/wani-matrimony': {
    title: 'Wani Matrimony — Find Your Wani Life Partner | Wani Connect',
    description:
      'Dedicated Wani matrimony platform for Ladshakhiya Wani families. Verified profiles, kundali matching, family manager access, and privacy-first search. Start free on Wani Connect.',
    keywords: 'Wani matrimony, Wani vivah, Wani shaadi, Wani lagnam, WaniConnect matrimony, Ladshakhiya Wani marriage',
    canonical: absoluteUrl('/wani-matrimony'),
  },
  '/ladshakhiya-wani-matrimony': {
    title: 'Ladshakhiya Wani Matrimony — Official Community Platform | Wani Connect',
    description:
      'Ladshakhiya Wani matrimony on Wani Connect — the community platform for Wani families seeking respectful, tradition-aware life partners with modern privacy and kundali matching.',
    keywords:
      'Ladshakhiya Wani matrimony, Ladshakhiya Wani lagnam, Ladshakhiya Wani shaadi, Ladshakhiya Wani vivah, Wani Connect',
    canonical: absoluteUrl('/ladshakhiya-wani-matrimony'),
  },
  '/sanskruti-parampara': {
    title: 'Sanskruti Parampara & Wani Matrimony — Wani Connect',
    description:
      'Honor Wani sanskruti parampara while finding your life partner. Wani Connect blends tradition with technology — family involvement, gotra-aware matching, and dignified matrimony.',
    keywords: 'Sanskruti Parampara Wani, Wani tradition matrimony, Wani parampara, Ladshakhiya Wani culture marriage',
    canonical: absoluteUrl('/sanskruti-parampara'),
  },
  '/ladshakhiya-wani-vivah': {
    title: 'लाडशाखीय वाणी विवाह — Wani Connect | Ladshakhiya Wani Vivah',
    description:
      'लाडशाखीय वाणी समाजासाठी खास विवाह व्यासपीठ. Wani Connect — गोपनीयता, कुंडली जुळणी, कुटुंब-प्रथम प्रोफाइल. वाणी Connect वर नोंदणी करा.',
    keywords: 'लाडशाखीय वाणी विवाह, वाणी matrimony, Wani vivah, Ladshakhiya Wani lagnam, वाणी Connect',
    canonical: absoluteUrl('/ladshakhiya-wani-vivah'),
    hreflang: [
      { lang: 'mr-IN', href: absoluteUrl('/ladshakhiya-wani-vivah') },
      { lang: 'en-IN', href: absoluteUrl('/ladshakhiya-wani-matrimony') },
      { lang: 'x-default', href: absoluteUrl('/welcome') },
    ],
  },
  '/stories': {
    title: 'Success Stories — Wani Connect Matrimony',
    description:
      'Families and candidates sharing their Wani Connect matrimony journey. Real stories from the Ladshakhiya Wani community.',
    keywords: 'Wani Connect success stories, Wani matrimony reviews, Ladshakhiya Wani marriage',
    canonical: absoluteUrl('/stories'),
  },
  '/guides/kundali-matching': {
    title: 'Kundali Matching Guide for Wani Matrimony — Wani Connect',
    description:
      'How kundali matching works on Wani Connect — ashtakoot, mangal dosha, and respectful astrological compatibility for Ladshakhiya Wani matrimony.',
    keywords: 'Wani kundali matching, Ladshakhiya Wani horoscope match, matrimony kundali',
    canonical: absoluteUrl('/guides/kundali-matching'),
  },
  '/guides/create-biodata': {
    title: 'How to Create a Matrimony Biodata — Wani Connect Guide',
    description:
      'Step-by-step guide to creating a complete Wani matrimony biodata on Wani Connect — photos, family, career, and cultural details families expect.',
    keywords: 'Wani matrimony biodata, Ladshakhiya Wani biodata format, marriage biodata guide',
    canonical: absoluteUrl('/guides/create-biodata'),
  },
  '/guides/wani-marriage-traditions': {
    title: 'Wani Marriage Traditions & Sanskruti Parampara — Wani Connect',
    description:
      'Understanding Ladshakhiya Wani marriage traditions, sanskruti parampara, and how modern matrimony respects community values on Wani Connect.',
    keywords: 'Wani marriage traditions, Sanskruti Parampara, Ladshakhiya Wani samaj marriage',
    canonical: absoluteUrl('/guides/wani-marriage-traditions'),
  },
  '/guides/matrimonial-profile-tips': {
    title: 'Matrimonial Profile Tips — Wani Connect Guide',
    description: 'Practical tips for creating a strong Wani matrimonial profile on Wani Connect — what Ladshakhiya Wani families look for.',
    keywords: 'Wani matrimonial profile, matrimony profile tips, Wani Connect biodata',
    canonical: absoluteUrl('/guides/matrimonial-profile-tips'),
  },
  '/guides/privacy-and-verification': {
    title: 'Privacy & Verification — Wani Connect Matrimony',
    description: 'How Wani Connect protects Ladshakhiya Wani matrimony profiles with WhatsApp verification, privacy controls, and chat after mutual interest.',
    keywords: 'Wani Connect privacy, matrimony verification, safe Wani matrimony',
    canonical: absoluteUrl('/guides/privacy-and-verification'),
  },
  '/about': {
    title: 'About Wani Connect — Ladshakhiya Wani Matrimony Platform',
    description: 'About Wani Connect — the official matrimonial platform for the Ladshakhiya Wani community at waniconnect.com.',
    keywords: 'About Wani Connect, WaniConnect, waniconnect.com, Ladshakhiya Wani matrimony platform',
    canonical: absoluteUrl('/about'),
  },
  '/contact': {
    title: 'Contact Wani Connect — Support & Community',
    description: 'Contact Wani Connect support for help with Wani matrimony profiles, verification, and community partnerships.',
    canonical: absoluteUrl('/contact'),
  },
  '/wani-vivah': {
    title: 'Wani Vivah — Marriage Matchmaking | Wani Connect',
    description: 'Wani vivah and Wani samaj vivah on Wani Connect — matrimony for Ladshakhiya Wani families at waniconnect.com.',
    keywords: 'Wani vivah, Wani samaj vivah, Wani Connect matrimony, Ladshakhiya Wani vivah',
    canonical: absoluteUrl('/wani-vivah'),
  },
  '/wani-marriage': {
    title: 'Wani Marriage — Find a Life Partner | Wani Connect',
    description: 'Wani marriage matchmaking for Ladshakhiya Wani families — biodata, kundali matching, and privacy on Wani Connect.',
    keywords: 'Wani marriage, Wani Connect marriage, Ladshakhiya Wani marriage bureau',
    canonical: absoluteUrl('/wani-marriage'),
  },
  '/wani-community': {
    title: 'Ladshakhiya Wani Community — Wani Connect',
    description: 'The Ladshakhiya Wani community and Wani samaj vivah resources on Wani Connect — waniconnect.com.',
    keywords: 'Ladshakhiya Wani community, Wani samaj, Wani community marriage',
    canonical: absoluteUrl('/wani-community'),
  },
  '/wani-matrimony-biodata': {
    title: 'Wani Matrimonial Biodata — Wani Connect',
    description: 'Create a complete Wani matrimonial biodata on Wani Connect — gotra, family, career, photos, and kundali details.',
    keywords: 'Wani matrimonial biodata, Wani marriage biodata, Wani vivah biodata',
    canonical: absoluteUrl('/wani-matrimony-biodata'),
  },
};
