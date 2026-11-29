import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { DESCRIPTION_MAX, DESCRIPTION_MIN } from '../src/lib/seo/meta';

const DOCS_ROOT = 'src/content/docs';
/** Starlight renders `<title>` as "{title} — Uncava Docs"; the whole must stay within 60 characters. */
const TITLE_MAX = 60 - ' — Uncava Docs'.length;

interface DocsPage {
  file: string;
  route: string;
  title: string;
  description: string;
  keywords: string[];
  body: string;
}

function markdownFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.name.endsWith('.md') ? [path] : [];
  });
}

function readPage(file: string): DocsPage {
  const source = readFileSync(file, 'utf8');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${file} has no frontmatter`);
  const data = parse(match[1] ?? '') as { title: string; description: string; keywords?: string[] };
  return {
    file,
    route: `/${relative(DOCS_ROOT, file).replace(/\.md$/, '')}`,
    title: data.title,
    description: data.description,
    keywords: data.keywords ?? [],
    body: match[2] ?? '',
  };
}

const pages = markdownFiles(DOCS_ROOT).map(readPage);
const routes = new Set(pages.map((page) => page.route));

describe('docs pages', () => {
  it('each has a unique title that fits the browser tab with the site name', () => {
    for (const page of pages) {
      expect(page.title.length, page.file).toBeLessThanOrEqual(TITLE_MAX);
    }
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
  });

  it('each has a unique description within the search-result budget', () => {
    for (const page of pages) {
      expect(page.description.length, page.file).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
      expect(page.description.length, page.file).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
  });

  it('each carries search keywords that are not already its title', () => {
    for (const page of pages) {
      expect(page.keywords.length, page.file).toBeGreaterThanOrEqual(3);
      for (const keyword of page.keywords) {
        expect(page.title.toLowerCase(), page.file).not.toBe(keyword.toLowerCase());
      }
    }
  });

  it('links only to docs pages and files that exist', () => {
    for (const page of pages) {
      for (const [, target] of page.body.matchAll(/\]\((\/docs\/[^)#\s]+)/g)) {
        const exists = routes.has(target ?? '') || existsSync(join('public', target ?? ''));
        expect(exists, `${page.file} → ${target}`).toBe(true);
      }
    }
  });

  it('shows only screens that exist, each described for a screen reader', () => {
    for (const page of pages) {
      for (const [, alt, path] of page.body.matchAll(/!\[([^\]]*)\]\((\.[^)\s]+)\)/g)) {
        expect(alt?.trim().length, `${page.file} → ${path}`).toBeGreaterThan(10);
        expect(alt?.length, `${page.file} → ${path}`).toBeLessThanOrEqual(155);
        expect(existsSync(resolve(dirname(page.file), path ?? '')), `${page.file} → ${path}`).toBe(
          true,
        );
      }
    }
  });

  it('gives every walkthrough a poster, controls, a label and a file that exists', () => {
    for (const page of pages) {
      for (const [video] of page.body.matchAll(/<video[\s\S]*?<\/video>/g)) {
        expect(video, page.file).toMatch(/\scontrols[\s>]/);
        expect(video, page.file).not.toMatch(/\sautoplay[\s>]/);
        expect(video, page.file).toMatch(/aria-label="[^"]{10,}"/);
        for (const [, src] of video.matchAll(/(?:poster|src)="(\/[^"]+)"/g)) {
          expect(existsSync(join('public', src ?? '')), `${page.file} → ${src}`).toBe(true);
        }
      }
    }
  });
});
