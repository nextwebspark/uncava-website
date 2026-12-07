import { describe, expect, it } from 'vitest';
import { contentDate, lastModifiedByPath } from './sitemap-lastmod';

const post = (path: string, frontmatter: string) => ({
  path,
  source: `---\n${frontmatter}\n---\n\nBody text.`,
});

describe('contentDate', () => {
  it('prefers the updated date over the publication date', () => {
    const source = '---\npubDate: 2026-09-14\nupdatedDate: 2026-10-02\n---\nBody';

    expect(contentDate(source)?.toISOString()).toBe('2026-10-02T00:00:00.000Z');
  });

  it('reads a docs page’s lastUpdated', () => {
    expect(contentDate('---\nlastUpdated: 2026-11-29\n---\n')?.toISOString()).toBe(
      '2026-11-29T00:00:00.000Z',
    );
  });

  it('has no date for a page whose author recorded none', () => {
    expect(contentDate('---\ntitle: Undated\n---\n')).toBeUndefined();
    expect(contentDate('No front matter at all.')).toBeUndefined();
    expect(contentDate('---\npubDate: not a date\n---\n')).toBeUndefined();
  });
});

describe('lastModifiedByPath', () => {
  it('dates each post and gives the blog index its newest post’s date', () => {
    const dates = lastModifiedByPath(
      [
        post('/blog/older', 'pubDate: 2026-09-14'),
        post('/blog/newer', 'pubDate: 2026-11-01'),
        post('/blog/unpublished', 'pubDate: 2026-12-01\ndraft: true'),
      ],
      [],
    );

    expect(dates.get('/blog/older')?.toISOString()).toBe('2026-09-14T00:00:00.000Z');
    expect(dates.get('/blog')?.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(dates.has('/blog/unpublished')).toBe(false);
  });

  it('dates docs pages and leaves undated ones out', () => {
    const dates = lastModifiedByPath(
      [],
      [post('/docs/help/faq', 'lastUpdated: 2026-11-29'), post('/docs/help/undated', 'title: x')],
    );

    expect([...dates.keys()]).toEqual(['/docs/help/faq']);
    expect(dates.has('/blog')).toBe(false);
  });
});
