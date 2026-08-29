#!/usr/bin/env node
/**
 * Post-build: emit route-specific index.html for public SEO URLs.
 * Nginx try_files serves build/<path>/index.html before the SPA shell.
 */
const fs = require('fs');
const path = require('path');
const {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  ORGANIZATION_JSONLD,
  WEBSITE_JSONLD,
  SEO_PAGES,
} = require('./seo-build-data.cjs');

const BUILD_DIR = path.join(__dirname, '..', 'build');
const SHELL_PATH = path.join(BUILD_DIR, 'index.html');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildJsonLdScripts(page) {
  const breadcrumbPaths = page.path.split('/').filter(Boolean);
  const breadcrumbItems = [{ name: SITE_NAME, path: '/welcome' }];
  let acc = '';
  breadcrumbPaths.forEach((segment) => {
    acc += `/${segment}`;
    breadcrumbItems.push({
      name: segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      path: acc,
    });
  });

  const blocks = [
    ORGANIZATION_JSONLD,
    WEBSITE_JSONLD,
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title,
      description: page.description,
      url: `${SITE_URL}${page.path}`,
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      about: {
        '@type': 'Thing',
        name: 'Ladshakhiya Wani matrimony',
        description: 'Matrimonial matchmaking for the Ladshakhiya Wani community',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems.map(({ name, path }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: `${SITE_URL}${path}`,
      })),
    },
    ...(page.jsonLdExtra || []),
  ];
  return blocks
    .map(
      (block) =>
        `<script type="application/ld+json">${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`,
    )
    .join('\n    ');
}

function buildHreflangTags(hreflang) {
  if (!hreflang?.length) return '';
  return hreflang
    .map(
      ({ lang, href }) =>
        `<link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}" />`,
    )
    .join('\n    ');
}

function buildPrerenderShell(page, template) {
  const canonical = `${SITE_URL}${page.path}`;
  const lang = page.lang || 'en';
  const keywords = page.keywords
    ? `<meta name="keywords" content="${escapeHtml(page.keywords)}" />`
    : '';

  const headInjection = `
    <meta name="description" content="${escapeHtml(page.description)}" />
    ${keywords}
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />
    <meta property="og:locale" content="en_IN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />
    ${buildHreflangTags(page.hreflang)}
    ${buildJsonLdScripts(page)}
    <title>${escapeHtml(page.title)}</title>`;

  const bodyInjection = `
    <main id="wani-seo-prerender" style="max-width:48rem;margin:0 auto;padding:2rem 1rem;font-family:system-ui,sans-serif;color:#2D1810;background:#F7F3EE;min-height:100dvh">
      <header style="margin-bottom:1.5rem">
        <a href="${SITE_URL}/welcome" style="font-weight:700;color:#6B1428;text-decoration:none">${escapeHtml(SITE_NAME)}</a>
      </header>
      <h1 style="font-size:1.75rem;line-height:1.25;margin:0 0 1rem;color:#6B1428">${escapeHtml(page.h1)}</h1>
      <p style="font-size:1.05rem;line-height:1.6;margin:0 0 1.5rem;color:#5C4033">${escapeHtml(page.intro)}</p>
      <p style="font-size:0.95rem;color:#5C4033"><a href="${SITE_URL}/signup" style="color:#6B1428;font-weight:600">Create your free Wani Connect profile</a> · <a href="${SITE_URL}/wani-matrimony" style="color:#6B1428">Wani matrimony</a> · <a href="${SITE_URL}/ladshakhiya-wani-matrimony" style="color:#6B1428">Ladshakhiya Wani matrimony</a></p>
    </main>`;

  let html = template;

  // Strip default SEO block from CRA shell (between theme-color scripts and manifest).
  html = html.replace(
    /<meta name="description"[\s\S]*?<title>[\s\S]*?<\/title>/,
    headInjection,
  );

  html = html.replace('<html lang="en">', `<html lang="${lang}">`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${bodyInjection}</div>`,
  );

  return html;
}

function writePageHtml(page, template) {
  const segments = page.path.split('/').filter(Boolean);
  const outDir = path.join(BUILD_DIR, ...segments);
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'index.html');
  fs.writeFileSync(outFile, buildPrerenderShell(page, template), 'utf8');
  console.log('Prerendered', page.path, '→', outFile);
}

function main() {
  if (!fs.existsSync(SHELL_PATH)) {
    console.error('Missing build/index.html — run react-scripts build first.');
    process.exit(1);
  }
  const template = fs.readFileSync(SHELL_PATH, 'utf8');
  for (const page of SEO_PAGES) {
    writePageHtml(page, template);
  }
  console.log(`Prerendered ${SEO_PAGES.length} SEO pages.`);
}

main();
