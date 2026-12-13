import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import astroConfig from '../astro.config.mjs';
import {
  effectiveHeaders,
  globToRegExp,
  loadFunctionsConfig,
  loadHostingConfig,
  parseCsp,
} from '../scripts/lib/firebase-headers';
import { providerOrigins } from '../src/lib/consent';

const hosting = loadHostingConfig();
const headersFor = (path: string) => effectiveHeaders(hosting.headers, path);
const cspFor = (path: string) => parseCsp(headersFor(path).get('content-security-policy'));

describe('firebase.json header globs', () => {
  it('match the way Firebase roots and expands them', () => {
    expect(globToRegExp('**').test('/')).toBe(true);
    expect(globToRegExp('/admin{,/**}').test('/admin')).toBe(true);
    expect(globToRegExp('/admin{,/**}').test('/admin/config.yml')).toBe(true);
    expect(globToRegExp('/admin{,/**}').test('/administrator')).toBe(false);
    expect(globToRegExp('/_astro/**').test('/blog')).toBe(false);
  });
});

describe('hosting config', () => {
  it('serves the Astro build with the same trailing-slash policy Astro builds with', () => {
    expect(hosting.public).toBe('dist');
    expect(hosting.cleanUrls).toBe(true);
    expect(hosting.trailingSlash).toBe(false);
    expect(astroConfig.trailingSlash).toBe('never');
    expect(astroConfig.build?.format).toBe('file');
  });

  it.each(['/', '/blog/some-post', '/docs/getting-started/introduction', '/admin'])(
    'sends the baseline security headers on %s',
    (path) => {
      const headers = headersFor(path);

      expect(headers.get('strict-transport-security')).toBe(
        'max-age=63072000; includeSubDomains; preload',
      );
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('x-frame-options')).toBe('DENY');
      expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(headers.get('permissions-policy')).toContain('camera=()');
      expect(cspFor(path).get('frame-ancestors')).toEqual(["'none'"]);
    },
  );

  it('keeps marketing pages self-only, plus the consented analytics tag, with no inline code', () => {
    const csp = cspFor('/contact');

    expect(csp.get('script-src')).toEqual([
      "'self'",
      ...providerOrigins['google-analytics']['script-src'],
    ]);
    expect(csp.get('style-src')).toEqual(["'self'"]);
    expect(headersFor('/contact').get('cross-origin-opener-policy')).toBe('same-origin');
  });

  it('loosens the docs only as far as Starlight, Pagefind and the consented analytics tag need', () => {
    const scriptSrc = cspFor('/docs/companies/import-a-spreadsheet').get('script-src') ?? [];

    expect(scriptSrc).toContain("'wasm-unsafe-eval'");
    expect(scriptSrc.filter((source) => source.startsWith('https:'))).toEqual(
      providerOrigins['google-analytics']['script-src'],
    );
  });

  it('allows the CMS its CDN and GitHub only under /admin, which is never indexed', () => {
    expect(cspFor('/admin').get('script-src')).toContain('https://unpkg.com');
    expect(cspFor('/admin').get('connect-src')).toContain('https://api.github.com');
    expect(headersFor('/admin').get('x-robots-tag')).toBe('noindex, nofollow');
    expect(headersFor('/admin').get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');

    expect(cspFor('/blog').get('script-src')).not.toContain('https://unpkg.com');
    expect(headersFor('/blog').get('x-robots-tag')).toBeUndefined();
  });

  it('lets the CMS reach its sign-in Worker, which refreshes expiring GitHub tokens', () => {
    const cms = parse(readFileSync('public/admin/config.yml', 'utf8')) as {
      backend: { base_url: string };
    };
    const authOrigin = new URL(cms.backend.base_url).origin;

    expect(cspFor('/admin').get('connect-src')).toContain(authOrigin);
    expect(cspFor('/blog').get('connect-src') ?? []).not.toContain(authOrigin);
  });

  it('caches hashed assets forever and HTML not at all', () => {
    expect(headersFor('/_astro/index.Bx1.css').get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(headersFor('/security').get('cache-control')).toBe('public, max-age=0, must-revalidate');
  });

  it('keeps the enquiry endpoint out of caches and search results', () => {
    expect(headersFor('/api/enquiry').get('cache-control')).toBe('no-store');
    expect(headersFor('/api/enquiry').get('x-robots-tag')).toBe('noindex, nofollow');
  });

  it('serves security.txt as plain text, and deploys the .well-known folder at all', () => {
    expect(headersFor('/.well-known/security.txt').get('content-type')).toBe(
      'text/plain; charset=utf-8',
    );
    expect(
      hosting.ignore.some((pattern) => pattern === '**/.*' || pattern.includes('well-known')),
    ).toBe(false);
  });
});

describe('files written for assistants and agents', () => {
  it('serves the Markdown copies of pages as Markdown, kept out of the index in favour of the HTML', () => {
    for (const path of ['/docs/getting-started/introduction.md', '/blog/some-post.md']) {
      expect(headersFor(path).get('content-type')).toBe('text/markdown; charset=utf-8');
      expect(headersFor(path).get('x-robots-tag')).toBe('noindex');
    }
    expect(headersFor('/docs/getting-started/introduction').get('x-robots-tag')).toBeUndefined();
  });

  it('serves llms.txt and llms-full.txt as UTF-8 plain text', () => {
    for (const path of ['/llms.txt', '/llms-full.txt']) {
      expect(headersFor(path).get('content-type')).toBe('text/plain; charset=utf-8');
    }
  });
});

describe('enquiry endpoint', () => {
  const rewrite = hosting.rewrites.find((rule) => rule.source === '/api/enquiry');

  it('is served from our own origin, so the form posts under form-action self', () => {
    expect(rewrite?.function).toEqual({ functionId: 'enquiry' });
    expect(cspFor('/contact').get('form-action')).toEqual(["'self'"]);
  });

  // A region pinned on the rewrite fails every preview deploy while the deployed function still
  // runs elsewhere; without one, Hosting follows the region the function is deployed in.
  it('runs in the EU, with the region set once, on the function', () => {
    const source = readFileSync('functions/src/index.ts', 'utf8');
    expect(source).toContain("region: 'europe-west4'");
  });

  it('deploys as its own codebase, so a website deploy never touches other functions in the project', () => {
    const functions = loadFunctionsConfig();
    expect(functions).toHaveLength(1);
    expect(functions[0]).toMatchObject({ source: 'functions', codebase: 'website' });
  });
});
