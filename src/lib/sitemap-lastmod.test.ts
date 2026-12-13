import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { frontmatterValue, lastModifiedByPath } from './sitemap-lastmod';

function write(file: string, frontmatter: string): void {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `---\n${frontmatter}\n---\n\nBody.\n`);
}

function contentTree() {
  const root = mkdtempSync(join(tmpdir(), 'lastmod-'));
  const dirs = { blog: join(root, 'blog'), docs: join(root, 'docs'), legal: join(root, 'legal') };
  write(join(dirs.blog, 'first-post.md'), 'title: First\npubDate: 2026-09-14');
  write(join(dirs.blog, 'revised-post.md'), 'pubDate: 2026-10-01\nupdatedDate: 2026-11-20');
  write(join(dirs.blog, 'unpublished.md'), 'pubDate: 2026-12-01\ndraft: true');
  write(join(dirs.docs, 'docs/positions/the-brief.md'), 'title: Brief\nlastUpdated: 2026-11-29');
  write(join(dirs.docs, 'docs/developers/api.md'), 'title: API');
  write(join(dirs.legal, 'privacy.md'), "lastUpdated: '2026-12-03'");
  return dirs;
}

describe('lastModifiedByPath', () => {
  const dates = lastModifiedByPath(contentTree());
  const day = (path: string) => dates.get(path)?.toISOString().slice(0, 10);

  it('dates a post by its last update, falling back to publication', () => {
    expect(day('/blog/first-post')).toBe('2026-09-14');
    expect(day('/blog/revised-post')).toBe('2026-11-20');
  });

  it('dates the blog index by its newest published post and skips drafts', () => {
    expect(day('/blog')).toBe('2026-11-20');
    expect(dates.has('/blog/unpublished')).toBe(false);
  });

  it('dates docs and legal pages at the URL they are served from', () => {
    expect(day('/docs/positions/the-brief')).toBe('2026-11-29');
    expect(day('/privacy')).toBe('2026-12-03');
  });

  it('gives no date to a page whose content records none', () => {
    expect(dates.has('/docs/developers/api')).toBe(false);
  });
});

describe('frontmatterValue', () => {
  it('reads only the frontmatter, not the body', () => {
    expect(frontmatterValue('---\ntitle: A\n---\npubDate: 2020-01-01', 'pubDate')).toBeUndefined();
  });
});
