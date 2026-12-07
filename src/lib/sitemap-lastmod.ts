import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * Read at config time, before content collections exist, so the sitemap can carry a `lastmod` for
 * every page whose content records a date. Pages without one get none: a guessed date would teach
 * search engines to ignore the field.
 */

export function frontmatterValue(markdown: string, key: string): string | undefined {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)?.[1];
  if (!frontmatter) return undefined;
  const line = new RegExp(`^${key}:\\s*['"]?([^'"\\r\\n]+?)['"]?\\s*$`, 'm').exec(frontmatter);
  return line?.[1];
}

function frontmatterDate(markdown: string, key: string): Date | undefined {
  const value = frontmatterValue(markdown, key);
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return /\.mdx?$/.test(entry.name) ? [full] : [];
  });
}

function slugOf(file: string, root: string): string {
  return relative(root, file)
    .split(sep)
    .join('/')
    .replace(/\.mdx?$/, '');
}

function latest(dates: readonly Date[]): Date | undefined {
  return dates.reduce<Date | undefined>(
    (max, date) => (!max || date > max ? date : max),
    undefined,
  );
}

export interface ContentDirs {
  readonly blog: string;
  readonly docs: string;
  readonly legal: string;
}

/** URL path → the date its content last changed. */
export function lastModifiedByPath(dirs: ContentDirs): Map<string, Date> {
  const dates = new Map<string, Date>();

  const postDates: Date[] = [];
  for (const file of markdownFiles(dirs.blog)) {
    const markdown = readFileSync(file, 'utf8');
    if (frontmatterValue(markdown, 'draft') === 'true') continue;
    const date = frontmatterDate(markdown, 'updatedDate') ?? frontmatterDate(markdown, 'pubDate');
    if (!date) continue;
    dates.set(`/blog/${slugOf(file, dirs.blog)}`, date);
    postDates.push(date);
  }
  const newestPost = latest(postDates);
  if (newestPost) dates.set('/blog', newestPost);

  for (const file of markdownFiles(dirs.docs)) {
    const date = frontmatterDate(readFileSync(file, 'utf8'), 'lastUpdated');
    if (date) dates.set(`/${slugOf(file, dirs.docs)}`, date);
  }

  for (const file of markdownFiles(dirs.legal)) {
    const date = frontmatterDate(readFileSync(file, 'utf8'), 'lastUpdated');
    if (date) dates.set(`/${slugOf(file, dirs.legal)}`, date);
  }

  return dates;
}
