import { describe, expect, it } from 'vitest';
import { auditPages, auditSitemap, readPage, sitemapUrls } from './audit-dist';

const origin = 'https://uncava.com';
const description = 'A description long enough to sit comfortably inside the search budget.';

function html(parts: { title?: string; canonical?: string; robots?: string; h1s?: number } = {}) {
  const {
    title = 'Pricing — Uncava',
    canonical = `${origin}/pricing`,
    robots = 'index,follow',
    h1s = 1,
  } = parts;
  return `<html><head><title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${canonical}">
<meta property="og:image" content="${origin}/og/pricing.png">
<script type="application/ld+json">{"@context":"https://schema.org"}</script>
</head><body>${'<h1>Heading</h1>'.repeat(h1s)}</body></html>`;
}

describe('auditPages', () => {
  it('passes a page that a crawler can index as intended', () => {
    expect(auditPages([readPage({ route: '/pricing', html: html() })], origin)).toEqual([]);
  });

  it('catches a canonical that points at the .html file instead of the clean URL', () => {
    const page = readPage({
      route: '/pricing',
      html: html({ canonical: `${origin}/pricing.html` }),
    });

    expect(auditPages([page], origin)).toEqual([
      `/pricing: canonical is ${origin}/pricing.html, expected ${origin}/pricing.`,
    ]);
  });

  it('counts the title as a reader sees it, entities decoded', () => {
    const page = readPage({ route: '/pricing', html: html({ title: 'Search &amp; mapping' }) });

    expect(page.title).toBe('Search & mapping');
  });

  it('flags missing or repeated h1s and duplicate titles across pages', () => {
    const problems = auditPages(
      [
        readPage({ route: '/pricing', html: html({ h1s: 2 }) }),
        readPage({ route: '/about', html: html({ canonical: `${origin}/about` }) }),
      ],
      origin,
    );

    expect(problems).toContain('/pricing: has 2 h1 elements; use exactly one.');
    expect(problems.some((problem) => problem.startsWith('/about: same title as /pricing'))).toBe(
      true,
    );
  });

  it('leaves noindex pages out of every rule', () => {
    const page = readPage({ route: '/404', html: html({ robots: 'noindex,follow', h1s: 0 }) });

    expect(auditPages([page], origin)).toEqual([]);
  });
});

describe('auditSitemap', () => {
  const pages = [
    readPage({ route: '/pricing', html: html() }),
    readPage({ route: '/contact/thanks', html: html({ robots: 'noindex,follow' }) }),
    readPage({
      route: '/blog/republished',
      html: html({ canonical: 'https://elsewhere.example/original' }),
    }),
  ];

  it('expects every indexable, self-canonical page and nothing else', () => {
    expect(auditSitemap(pages, [`${origin}/pricing`], origin)).toEqual([]);
  });

  it('reports orphans and noindex pages in either direction', () => {
    expect(auditSitemap(pages, [`${origin}/contact/thanks`], origin)).toEqual([
      `${origin}/pricing is indexable but missing from the sitemap.`,
      `${origin}/contact/thanks is in the sitemap but is not an indexable page.`,
    ]);
  });

  it('reads the URLs out of a sitemap file', () => {
    const xml = `<urlset><url><loc>${origin}/</loc><lastmod>2026-12-01</lastmod></url></urlset>`;

    expect(sitemapUrls(xml)).toEqual([`${origin}/`]);
  });
});
