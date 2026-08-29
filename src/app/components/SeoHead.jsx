import { Helmet } from 'react-helmet-async';
import { DEFAULT_OG_IMAGE, DEFAULT_SEO, SITE_NAME } from '../../config/seo';

/**
 * Per-route SEO tags — title, description, canonical, Open Graph, Twitter, JSON-LD, hreflang.
 */
export function SeoHead({
  title,
  description,
  keywords,
  canonical,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  noindex = false,
  jsonLd,
  hreflang,
}) {
  const resolvedTitle = title || DEFAULT_SEO.title;
  const resolvedDescription = description || DEFAULT_SEO.description;
  const resolvedKeywords = keywords || DEFAULT_SEO.keywords;
  const robots = noindex ? 'noindex, nofollow' : 'index, follow';
  const gscVerification = process.env.REACT_APP_GSC_VERIFICATION?.trim();

  const jsonLdBlocks = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];

  return (
    <Helmet prioritizeSeoTags>
      <html lang={hreflang?.some((h) => h.lang.startsWith('mr')) ? 'mr' : 'en'} />
      <title>{resolvedTitle}</title>
      <meta name="description" content={resolvedDescription} />
      {resolvedKeywords ? <meta name="keywords" content={resolvedKeywords} /> : null}
      <meta name="robots" content={robots} />
      {gscVerification ? (
        <meta name="google-site-verification" content={gscVerification} />
      ) : null}
      {canonical ? <link rel="canonical" href={canonical} /> : null}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={resolvedTitle} />
      <meta property="og:description" content={resolvedDescription} />
      <meta property="og:type" content={ogType} />
      {canonical ? <meta property="og:url" content={canonical} /> : null}
      <meta property="og:image" content={ogImage} />
      <meta property="og:locale" content="en_IN" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={resolvedTitle} />
      <meta name="twitter:description" content={resolvedDescription} />
      <meta name="twitter:image" content={ogImage} />

      {hreflang?.map(({ lang, href }) => (
        <link key={`${lang}-${href}`} rel="alternate" hrefLang={lang} href={href} />
      ))}

      {jsonLdBlocks.map((block, index) => (
        <script key={`jsonld-${index}`} type="application/ld+json">
          {JSON.stringify(block)}
        </script>
      ))}
    </Helmet>
  );
}
