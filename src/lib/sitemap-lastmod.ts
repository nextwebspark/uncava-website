import { parse } from 'yaml';

export interface MarkdownFile {
  /** The page's path on the site, e.g. `/blog/my-post` or `/docs/help/faq`. */
  readonly path: string;
  readonly source: string;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

function frontmatterOf(source: string): Record<string, unknown> {
  const match = FRONTMATTER.exec(source);
  const data: unknown = match?.[1] ? parse(match[1]) : undefined;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : {};
}

function toDate(value: unknown): Date | undefined {
  if (!(typeof value === 'string' || value instanceof Date)) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** The date a page's content last changed, as its author recorded it; undefined when none is. */
export function contentDate(source: string): Date | undefined {
  const data = frontmatterOf(source);
  return toDate(data['updatedDate']) ?? toDate(data['lastUpdated']) ?? toDate(data['pubDate']);
}

/**
 * Sitemap `lastmod` values keyed by page path. Only pages whose author recorded a date get one: an
 * invented date (the build time) teaches search engines to ignore every lastmod on the site.
 * The blog index takes its newest post's date. Drafts are skipped because they are never built.
 */
export function lastModifiedByPath(
  posts: readonly MarkdownFile[],
  docs: readonly MarkdownFile[],
): Map<string, Date> {
  const dates = new Map<string, Date>();
  let newestPost: Date | undefined;

  for (const post of posts) {
    if (frontmatterOf(post.source)['draft'] === true) continue;
    const date = contentDate(post.source);
    if (!date) continue;
    dates.set(post.path, date);
    if (!newestPost || date > newestPost) newestPost = date;
  }
  if (newestPost) dates.set('/blog', newestPost);

  for (const doc of docs) {
    const date = contentDate(doc.source);
    if (date) dates.set(doc.path, date);
  }
  return dates;
}
