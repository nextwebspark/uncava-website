import { TITLE_MAX } from './seo/meta';
import { absoluteUrl } from './seo/url';
import { site } from './site';

export interface HeadEntry {
  tag: string;
  attrs?: Record<string, string | boolean | undefined> | undefined;
  content?: string | undefined;
}

/**
 * Starlight derives the canonical and og:url from the built file name, so with `build.format: 'file'`
 * every docs page would declare its `.html` address — one Firebase `cleanUrls` redirects away from
 * and the sitemap never lists. This rewrites them to the clean URL, brings og:site_name and og:locale
 * in line with the rest of the site, and drops the " — Uncava Docs" suffix from a title it would push
 * past what search results show, as `composeTitle()` does for every other page.
 */
export function normalizeDocsHead(head: HeadEntry[], pathname: string, pageTitle: string): void {
  const url = absoluteUrl(pathname);
  for (const entry of head) {
    if (entry.tag === 'title' && (entry.content?.length ?? 0) > TITLE_MAX)
      entry.content = pageTitle;
    const attrs = entry.attrs;
    if (!attrs) continue;
    if (entry.tag === 'link' && attrs['rel'] === 'canonical') attrs['href'] = url;
    if (entry.tag !== 'meta') continue;
    if (attrs['property'] === 'og:url') attrs['content'] = url;
    if (attrs['property'] === 'og:site_name') attrs['content'] = site.name;
    if (attrs['property'] === 'og:locale') attrs['content'] = site.ogLocale;
  }
}
