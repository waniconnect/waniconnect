#!/usr/bin/env node
/**
 * Regenerates public/sitemap.xml from src/config/seo.js paths at build time.
 * Run: node scripts/generate-sitemap.cjs
 */
const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://waniconnect.com';
const LASTMOD = new Date().toISOString().slice(0, 10);

const PATHS = [
  { path: '/welcome', changefreq: 'weekly', priority: '1.0' },
  { path: '/wani-matrimony', changefreq: 'weekly', priority: '0.95' },
  { path: '/ladshakhiya-wani-matrimony', changefreq: 'weekly', priority: '0.95' },
  { path: '/sanskruti-parampara', changefreq: 'monthly', priority: '0.9' },
  { path: '/ladshakhiya-wani-vivah', changefreq: 'weekly', priority: '0.9' },
  { path: '/plans', changefreq: 'monthly', priority: '0.85' },
  { path: '/stories', changefreq: 'monthly', priority: '0.8' },
  { path: '/guides/kundali-matching', changefreq: 'monthly', priority: '0.75' },
  { path: '/guides/create-biodata', changefreq: 'monthly', priority: '0.75' },
  { path: '/guides/wani-marriage-traditions', changefreq: 'monthly', priority: '0.75' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
  { path: '/usage', changefreq: 'yearly', priority: '0.4' },
];

const urls = PATHS.map(
  ({ path: p, changefreq, priority }) => `  <url>
    <loc>${SITE_URL}${p}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

const outPublic = path.join(__dirname, '..', 'public', 'sitemap.xml');
const outBuild = path.join(__dirname, '..', 'build', 'sitemap.xml');

fs.writeFileSync(outPublic, xml, 'utf8');
console.log('Wrote', outPublic);

if (fs.existsSync(path.join(__dirname, '..', 'build'))) {
  fs.writeFileSync(outBuild, xml, 'utf8');
  console.log('Wrote', outBuild);
}
