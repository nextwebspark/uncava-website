import { describe, expect, it } from 'vitest';
import { normalizeDocsHead, type HeadEntry } from './docs-head';

function starlightHead(): HeadEntry[] {
  const htmlUrl = 'https://uncava.com/docs/getting-started/introduction.html';
  return [
    { tag: 'title', content: 'Introduction — Uncava Docs' },
    { tag: 'link', attrs: { rel: 'canonical', href: htmlUrl } },
    { tag: 'meta', attrs: { property: 'og:url', content: htmlUrl } },
    { tag: 'meta', attrs: { property: 'og:site_name', content: 'Uncava Docs' } },
    { tag: 'meta', attrs: { property: 'og:locale', content: 'en' } },
    { tag: 'meta', attrs: { name: 'description', content: 'Unchanged' } },
  ];
}

const attr = (head: HeadEntry[], key: string, value: string, read: string) =>
  head.find((entry) => entry.attrs?.[key] === value)?.attrs?.[read];

describe('normalizeDocsHead', () => {
  it('points the canonical and og:url at the clean address the sitemap lists', () => {
    const head = starlightHead();
    normalizeDocsHead(head, '/docs/getting-started/introduction.html', 'Introduction');
    const clean = 'https://uncava.com/docs/getting-started/introduction';
    expect(attr(head, 'rel', 'canonical', 'href')).toBe(clean);
    expect(attr(head, 'property', 'og:url', 'content')).toBe(clean);
  });

  it('names the site and locale the way every other page does', () => {
    const head = starlightHead();
    normalizeDocsHead(head, '/docs/getting-started/introduction', 'Introduction');
    expect(attr(head, 'property', 'og:site_name', 'content')).toBe('Uncava');
    expect(attr(head, 'property', 'og:locale', 'content')).toBe('en_GB');
    expect(attr(head, 'name', 'description', 'content')).toBe('Unchanged');
  });

  it('keeps the docs suffix only while the title fits in a search result', () => {
    const short = starlightHead();
    normalizeDocsHead(short, '/docs/getting-started/introduction', 'Introduction');
    expect(short[0]?.content).toBe('Introduction — Uncava Docs');

    const longTitle = 'Connect AI apps to Uncava through the Model Context Protocol';
    const long: HeadEntry[] = [{ tag: 'title', content: `${longTitle} — Uncava Docs` }];
    normalizeDocsHead(long, '/docs/ai/connect-ai-apps', longTitle);
    expect(long[0]?.content).toBe(longTitle);
  });
});
