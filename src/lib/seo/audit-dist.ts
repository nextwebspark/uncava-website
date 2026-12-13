/**
 * The post-build SEO audit's rules, kept free of site imports so `scripts/check-seo.ts` can run it
 * under plain Node. Each built page is judged on what a crawler actually receives.
 */

export const AUDIT_TITLE_MAX = 60;
export const AUDIT_DESCRIPTION_MIN = 50;
export const AUDIT_DESCRIPTION_MAX = 160;

export interface BuiltPage {
  /** The clean route the page is served at: `/`, `/blog`, `/docs/a/b`. */
  readonly route: string;
  readonly html: string;
}

export interface PageFacts {
  readonly route: string;
  readonly indexable: boolean;
  readonly title: string | undefined;
  readonly description: string | undefined;
  readonly canonical: string | undefined;
  readonly h1Count: number;
  readonly hasOgImage: boolean;
  readonly jsonLdErrors: number;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function metaContent(html: string, key: 'name' | 'property', value: string): string | undefined {
  for (const match of html.matchAll(/<meta\b[^>]*>/g)) {
    const tag = match[0];
    if (!tag.includes(`${key}="${value}"`)) continue;
    const content = /\bcontent="([^"]*)"/.exec(tag)?.[1];
    if (content !== undefined) return decodeEntities(content);
  }
  return undefined;
}

export function readPage(page: BuiltPage): PageFacts {
  const { html } = page;
  const robots = metaContent(html, 'name', 'robots') ?? '';
  const title = /<title>([\s\S]*?)<\/title>/.exec(html)?.[1];
  const canonical = /<link\b[^>]*\brel="canonical"[^>]*>/.exec(html)?.[0];
  const jsonLdBlocks = [
    ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ];
  return {
    route: page.route,
    indexable: !robots.includes('noindex'),
    title: title === undefined ? undefined : decodeEntities(title.trim()),
    description: metaContent(html, 'name', 'description'),
    canonical: canonical ? /\bhref="([^"]*)"/.exec(canonical)?.[1] : undefined,
    h1Count: html.match(/<h1\b/g)?.length ?? 0,
    hasOgImage: metaContent(html, 'property', 'og:image') !== undefined,
    jsonLdErrors: jsonLdBlocks.filter((block) => {
      try {
        JSON.parse(block[1] ?? '');
        return false;
      } catch {
        return true;
      }
    }).length,
  };
}

export function urlFor(route: string, origin: string): string {
  return route === '/' ? `${origin}/` : `${origin}${route}`;
}

/** A page that names another site's copy as canonical is not ours to list in the sitemap. */
function selfCanonical(facts: PageFacts, origin: string): boolean {
  return facts.canonical === undefined || new URL(facts.canonical).origin === origin;
}

export function auditPages(pages: readonly PageFacts[], origin: string): string[] {
  const problems: string[] = [];
  const indexable = pages.filter((page) => page.indexable);

  for (const page of indexable) {
    const at = page.route;
    if (page.h1Count !== 1)
      problems.push(`${at}: has ${page.h1Count} h1 elements; use exactly one.`);
    if (!page.title) problems.push(`${at}: has no <title>.`);
    else if (page.title.length > AUDIT_TITLE_MAX)
      problems.push(`${at}: title is ${page.title.length} characters: "${page.title}".`);
    const length = page.description?.length ?? 0;
    if (length < AUDIT_DESCRIPTION_MIN || length > AUDIT_DESCRIPTION_MAX)
      problems.push(`${at}: description is ${length} characters; keep it within 50–160.`);
    if (!page.canonical) problems.push(`${at}: has no canonical link.`);
    else if (selfCanonical(page, origin) && page.canonical !== urlFor(at, origin))
      problems.push(`${at}: canonical is ${page.canonical}, expected ${urlFor(at, origin)}.`);
    if (!page.hasOgImage) problems.push(`${at}: has no og:image.`);
    if (page.jsonLdErrors > 0) problems.push(`${at}: has JSON-LD that does not parse.`);
  }

  for (const field of ['title', 'description'] as const) {
    const seen = new Map<string, string>();
    for (const page of indexable) {
      const value = page[field];
      if (!value) continue;
      const first = seen.get(value);
      if (first) problems.push(`${page.route}: same ${field} as ${first}: "${value}".`);
      else seen.set(value, page.route);
    }
  }

  return problems;
}

export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decodeEntities(match[1] ?? ''));
}

/** The sitemap must list every indexable page that is its own canonical, and nothing else. */
export function auditSitemap(
  pages: readonly PageFacts[],
  listed: readonly string[],
  origin: string,
): string[] {
  const expected = new Set(
    pages
      .filter((page) => page.indexable && selfCanonical(page, origin))
      .map((page) => urlFor(page.route, origin)),
  );
  const actual = new Set(listed);
  return [
    ...[...expected]
      .filter((url) => !actual.has(url))
      .map((url) => `${url} is indexable but missing from the sitemap.`),
    ...[...actual]
      .filter((url) => !expected.has(url))
      .map((url) => `${url} is in the sitemap but is not an indexable page.`),
  ];
}
