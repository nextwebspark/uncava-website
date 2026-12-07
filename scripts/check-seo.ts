import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import {
  auditPages,
  auditSitemap,
  readPage,
  sitemapUrls,
  type PageFacts,
} from '../src/lib/seo/audit-dist.ts';

/**
 * Post-build audit: what a crawler receives from dist. Every indexable page has one h1, a title and
 * description within budget and unique, a canonical at its clean URL, an OG image and valid JSON-LD;
 * the sitemap lists exactly those pages. A Starlight or Astro change that alters the head fails here.
 */

const distDir = 'dist';
const origin = 'https://uncava.com';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'admin' ? [] : htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

function routeFor(file: string): string {
  const path = `/${relative(distDir, file).split(sep).join('/')}`.replace(/\.html$/, '');
  return path.replace(/\/index$/, '') || '/';
}

const pages: PageFacts[] = htmlFiles(distDir)
  .map((file) => ({ route: routeFor(file), html: readFileSync(file, 'utf8') }))
  .filter((page) => !page.html.includes('http-equiv="refresh"'))
  .map(readPage);

const listed = readdirSync(distDir)
  .filter((name) => /^sitemap-\d+\.xml$/.test(name))
  .flatMap((name) => sitemapUrls(readFileSync(join(distDir, name), 'utf8')));

const problems = [...auditPages(pages, origin), ...auditSitemap(pages, listed, origin)];

if (problems.length > 0) {
  console.error(`SEO audit failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

const indexable = pages.filter((page) => page.indexable).length;
console.warn(`SEO audit passed: ${indexable} indexable pages, ${listed.length} in the sitemap.`);
