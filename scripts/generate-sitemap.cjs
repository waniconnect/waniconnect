#!/usr/bin/env node
/**
 * Regenerates public/sitemap.xml and build/sitemap.xml from scripts/seo-build-data.cjs
 */
const fs = require('fs');
const path = require('path');
const { SITE_URL, SITEMAP_PATHS } = require('./seo-build-data.cjs');

const LASTMOD = new Date().toISOString().slice(0, 10);

const urls = SITEMAP_PATHS.map(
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
