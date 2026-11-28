import { getCollection } from 'astro:content';
import { getPublishedPosts } from './content';
import type { MarkdownPage } from './llms';

/** Docs pages and published posts: the pages whose source is already Markdown. */
export async function getMarkdownPages(): Promise<{ docs: MarkdownPage[]; posts: MarkdownPage[] }> {
  const docs = (await getCollection('docs'))
    .toSorted((a, b) => a.id.localeCompare(b.id))
    .map((doc) => ({
      title: doc.data.title,
      description: doc.data.description ?? '',
      path: `/${doc.id}`,
      body: doc.body ?? '',
      updated: doc.data.lastUpdated instanceof Date ? doc.data.lastUpdated : undefined,
    }));
  const posts = (await getPublishedPosts()).map((post) => ({
    title: post.data.title,
    description: post.data.description,
    path: `/blog/${post.id}`,
    body: post.body ?? '',
    updated: post.data.updatedDate ?? post.data.pubDate,
  }));
  return { docs, posts };
}
