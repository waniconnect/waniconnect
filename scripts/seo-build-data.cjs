/**
 * Single source of truth for build-time SEO (sitemap + prerender).
 * Keep in sync with src/config/seo.js PAGE_SEO / SITEMAP_PATHS.
 */
const SITE_URL = 'https://waniconnect.com';
const SITE_NAME = 'Wani Connect';
const DEFAULT_OG_IMAGE = `${SITE_URL}/brand-logo-mark.png`;

const ORGANIZATION_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  alternateName: ['WaniConnect', 'वाणी Connect', 'Wani Connect Matrimony'],
  url: SITE_URL,
  logo: DEFAULT_OG_IMAGE,
  description:
    'Wani Connect is the matrimonial platform for the Ladshakhiya Wani community in Maharashtra — privacy-first profiles, kundali matching, and family-managed biodata.',
};

const WEBSITE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: ['en-IN', 'mr-IN'],
  publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
};

/** @type {Array<{path:string,changelreq?:string,priority?:string,title:string,description:string,keywords?:string,h1:string,intro:string,lang?:string,hreflang?:Array<{lang:string,href:string}>,jsonLdExtra?:object[]}>} */
const SEO_PAGES = [
  {
    path: '/welcome',
    changefreq: 'weekly',
    priority: '1.0',
    title: 'Wani Connect — Ladshakhiya Wani Matrimony | वाणी Connect',
    description:
      'Matrimony for the Ladshakhiya Wani community — fair, private, and built for families. Create profiles, match with kundali compatibility, chat securely. Join Wani Connect at waniconnect.com.',
    keywords:
      'Wani Connect, waniconnect, Wani matrimony, Ladshakhiya Wani, वाणी Connect, Wani community marriage',
    h1: 'Matrimony for the Wani community — fair, private, and built for families',
    intro:
      'Wani Connect (waniconnect.com) is the matrimonial platform for Ladshakhiya Wani families in Maharashtra and across India. Equal visibility, kundali matching, family profiles, and chat after mutual interest — not a dating app.',
    hreflang: [
      { lang: 'en-IN', href: `${SITE_URL}/welcome` },
      { lang: 'mr-IN', href: `${SITE_URL}/ladshakhiya-wani-vivah` },
      { lang: 'x-default', href: `${SITE_URL}/welcome` },
    ],
  },
  {
    path: '/wani-matrimony',
    changefreq: 'weekly',
    priority: '0.95',
    title: 'Wani Matrimony — Find Your Wani Life Partner | Wani Connect',
    description:
      'Dedicated Wani matrimony platform for Ladshakhiya Wani families. Verified profiles, kundali matching, family manager access, and privacy-first search. Start free on Wani Connect.',
    keywords: 'Wani matrimony, Wani vivah, Wani marriage, WaniConnect matrimony, Ladshakhiya Wani marriage',
    h1: 'Wani Matrimony — Find Your Life Partner in the Wani Community',
    intro:
      'Wani Connect is the dedicated matrimony platform for Ladshakhiya Wani families. Whether you search for Wani matrimony, Wani vivah, or Wani marriage, you get a private, family-first experience on waniconnect.com.',
  },
  {
    path: '/ladshakhiya-wani-matrimony',
    changefreq: 'weekly',
    priority: '0.95',
    title: 'Ladshakhiya Wani Matrimony — Official Community Platform | Wani Connect',
    description:
      'Ladshakhiya Wani matrimony on Wani Connect — the community platform for Wani families seeking respectful, tradition-aware life partners with modern privacy and kundali matching.',
    keywords: 'Ladshakhiya Wani matrimony, Ladshakhiya Wani marriage, Ladshakhiya Wani vivah, Wani Connect',
    h1: 'Ladshakhiya Wani Matrimony — Community Platform for Marriage',
    intro:
      'Searching for Ladshakhiya Wani matrimony or Ladshakhiya Wani marriage? Wani Connect at waniconnect.com is where Wani families create biodata, search matches, and connect with dignity.',
  },
  {
    path: '/sanskruti-parampara',
    changefreq: 'monthly',
    priority: '0.9',
    title: 'Wani Sanskruti & Parampara — Wani Connect Matrimony',
    description:
      'Honor Wani sanskruti and parampara while finding your life partner. Wani Connect blends tradition with technology — family involvement, gotra-aware matching, and dignified matrimony.',
    keywords: 'Wani sanskruti, Wani parampara, Wani tradition matrimony, Ladshakhiya Wani culture marriage',
    h1: 'Wani Sanskruti & Parampara — Matrimony on Wani Connect',
    intro:
      'Wani sanskruti parampara — culture, gotra, kuldevi, language, and family values — belongs at the center of matrimony. Wani Connect honors parampara while giving families modern privacy and kundali tools.',
  },
  {
    path: '/ladshakhiya-wani-vivah',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'लाडशाखीय वाणी विवाह — Wani Connect | Ladshakhiya Wani Vivah',
    description:
      'लाडशाखीय वाणी समाजासाठी खास विवाह व्यासपीठ. Wani Connect — गोपनीयता, कुंडली जुळणी, कुटुंब-प्रथम प्रोफाइल. waniconnect.com',
    keywords: 'लाडशाखीय वाणी विवाह, वाणी matrimony, Wani vivah, वाणी Connect, Wani samaj vivah',
    h1: 'लाडशाखीय वाणी विवाह — Wani Connect',
    intro:
      'लाडशाखीय वाणी समाजासाठी खास विवाह व्यासपीठ. Wani Connect (waniconnect.com) — गोपनीयता, कुंडली जुळणी, कुटुंब-प्रथम प्रोफाइल, आणि WhatsApp OTP सत्यापन.',
    lang: 'mr',
    hreflang: [
      { lang: 'mr-IN', href: `${SITE_URL}/ladshakhiya-wani-vivah` },
      { lang: 'en-IN', href: `${SITE_URL}/ladshakhiya-wani-matrimony` },
      { lang: 'x-default', href: `${SITE_URL}/welcome` },
    ],
  },
  {
    path: '/about',
    changefreq: 'monthly',
    priority: '0.9',
    title: 'About Wani Connect — Ladshakhiya Wani Matrimony Platform',
    description: 'About Wani Connect — the official matrimonial platform for the Ladshakhiya Wani community at waniconnect.com.',
    h1: 'About Wani Connect',
    intro: 'Wani Connect (waniconnect.com) is the matrimonial platform built for the Ladshakhiya Wani community — marriage-minded introductions with family involvement, privacy controls, and kundali compatibility.',
  },
  {
    path: '/wani-vivah',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'Wani Vivah — Marriage Matchmaking | Wani Connect',
    description: 'Wani vivah and Wani samaj vivah on Wani Connect — matrimony for Ladshakhiya Wani families at waniconnect.com.',
    h1: 'Wani Vivah — Marriage Matchmaking for the Wani Community',
    intro: 'Wani vivah on Wani Connect means marriage introductions within the Ladshakhiya Wani samaj — with family involvement, kundali matching, and privacy your elders expect.',
  },
  {
    path: '/wani-marriage',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'Wani Marriage — Find a Life Partner | Wani Connect',
    description: 'Wani marriage matchmaking for Ladshakhiya Wani families — biodata, kundali matching, and privacy on Wani Connect.',
    h1: 'Wani Marriage — Ladshakhiya Wani Life Partners on Wani Connect',
    intro: 'Looking for Wani marriage prospects? Wani Connect helps Ladshakhiya Wani families find compatible life partners through structured biodata and kundali scores.',
  },
  {
    path: '/wani-community',
    changefreq: 'monthly',
    priority: '0.85',
    title: 'Ladshakhiya Wani Community — Wani Connect',
    description: 'The Ladshakhiya Wani community and Wani samaj vivah resources on Wani Connect — waniconnect.com.',
    h1: 'Ladshakhiya Wani Community — Matrimony on Wani Connect',
    intro: 'The Ladshakhiya Wani community in Maharashtra has a proud history of social reform and unity. Wani Connect is the digital matrimony platform designed for this community.',
  },
  {
    path: '/wani-matrimony-biodata',
    changefreq: 'monthly',
    priority: '0.85',
    title: 'Wani Matrimonial Biodata — Wani Connect',
    description: 'Create a complete Wani matrimonial biodata on Wani Connect — gotra, family, career, photos, and kundali details.',
    h1: 'Wani Matrimonial Biodata — Create Yours on Wani Connect',
    intro: 'A clear Wani matrimonial biodata saves time for both families. Wani Connect walks you through education, gotra, career, family, photos, and kundali details.',
  },
  {
    path: '/plans',
    changefreq: 'monthly',
    priority: '0.85',
    title: 'Membership & Plans — Wani Connect Matrimony',
    description:
      'Transparent membership for Wani Connect — community-funded matrimony for Ladshakhiya Wani families. See how pricing supports privacy-first matchmaking.',
    h1: 'Wani Connect Membership & Plans',
    intro:
      'Wani Connect membership supports privacy-first Ladshakhiya Wani matrimony — equal profile visibility, no pay-to-boost ranking, and community-funded platform operations.',
  },
  {
    path: '/stories',
    changefreq: 'monthly',
    priority: '0.8',
    title: 'Success Stories — Wani Connect Matrimony',
    description:
      'Families and candidates sharing their Wani Connect matrimony journey. Real stories from the Ladshakhiya Wani community.',
    h1: 'Wani Connect Success Stories',
    intro:
      'Families and candidates from the Ladshakhiya Wani community share how they found meaningful connections through Wani matrimony on waniconnect.com.',
  },
  {
    path: '/guides/kundali-matching',
    changefreq: 'monthly',
    priority: '0.75',
    title: 'Kundali Matching Guide for Wani Matrimony — Wani Connect',
    description:
      'How kundali matching works on Wani Connect — ashtakoot, mangal dosha, and respectful astrological compatibility for Ladshakhiya Wani matrimony.',
    h1: 'Kundali Matching for Wani Matrimony',
    intro:
      'On Wani Connect, kundali matching helps Ladshakhiya Wani families evaluate astrological compatibility alongside personal and family preferences.',
  },
  {
    path: '/guides/create-biodata',
    changefreq: 'monthly',
    priority: '0.75',
    title: 'How to Create a Wani Matrimony Biodata — Wani Connect Guide',
    description:
      'Step-by-step guide to creating a complete Wani matrimony biodata on Wani Connect — photos, family, career, and cultural details families expect.',
    h1: 'How to Create Your Wani Matrimony Biodata',
    intro:
      'A complete Wani matrimonial biodata helps Ladshakhiya Wani families evaluate compatibility quickly. Wani Connect guides you through five structured biodata steps.',
  },
  {
    path: '/guides/wani-marriage-traditions',
    changefreq: 'monthly',
    priority: '0.75',
    title: 'Wani Marriage Traditions — Ladshakhiya Wani Samaj | Wani Connect',
    description:
      'Understanding Ladshakhiya Wani marriage traditions, sanskruti parampara, and how modern matrimony respects community values on Wani Connect.',
    h1: 'Wani Marriage Traditions & Ladshakhiya Wani Samaj',
    intro:
      'The Ladshakhiya Wani community has embraced progressive marriage resolutions — fair expenses, no dowry, and proposals from either side — while maintaining sanskruti parampara.',
  },
  {
    path: '/guides/matrimonial-profile-tips',
    changefreq: 'monthly',
    priority: '0.7',
    title: 'Matrimonial Profile Tips — Wani Connect Guide',
    description: 'Practical tips for creating a strong Wani matrimonial profile on Wani Connect.',
    h1: 'Matrimonial Profile Tips for Wani Families',
    intro: 'A thoughtful Wani Connect profile helps the right families find you faster.',
  },
  {
    path: '/guides/privacy-and-verification',
    changefreq: 'monthly',
    priority: '0.7',
    title: 'Privacy & Verification — Wani Connect Matrimony',
    description: 'How Wani Connect protects Ladshakhiya Wani matrimony profiles with verification and privacy controls.',
    h1: 'Privacy & Verification on Wani Connect',
    intro: 'Wani Connect is built so Ladshakhiya Wani families can search matrimony profiles without exposing phone numbers to everyone.',
  },
  {
    path: '/contact',
    changefreq: 'yearly',
    priority: '0.5',
    title: 'Contact Wani Connect — Support & Community',
    description: 'Contact Wani Connect support for help with Wani matrimony profiles and verification.',
    h1: 'Contact Wani Connect',
    intro: 'Need help with your Wani matrimony profile? Contact Wani Connect support at support@waniconnect.com.',
  },
  {
    path: '/privacy',
    changefreq: 'yearly',
    priority: '0.4',
    title: 'Privacy Policy — Wani Connect',
    description: 'How Wani Connect collects, uses, and protects personal data for Ladshakhiya Wani matrimony profiles.',
    h1: 'Wani Connect Privacy Policy',
    intro: 'Privacy policy for Wani Connect — the Ladshakhiya Wani matrimony platform at waniconnect.com.',
  },
  {
    path: '/terms',
    changefreq: 'yearly',
    priority: '0.4',
    title: 'Terms of Service — Wani Connect',
    description: 'Consumer terms for using Wani Connect matrimony platform.',
    h1: 'Wani Connect Terms of Service',
    intro: 'Terms of service for Wani Connect matrimony platform.',
  },
  {
    path: '/usage',
    changefreq: 'yearly',
    priority: '0.4',
    title: 'Usage Policy — Wani Connect',
    description: 'Acceptable use policy for Wani Connect matrimony community.',
    h1: 'Wani Connect Usage Policy',
    intro: 'Acceptable use policy for the Wani Connect matrimony community.',
  },
];

module.exports = {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  ORGANIZATION_JSONLD,
  WEBSITE_JSONLD,
  SEO_PAGES,
  SITEMAP_PATHS: SEO_PAGES.map(({ path, changefreq, priority }) => ({
    path,
    changefreq,
    priority,
  })),
};
