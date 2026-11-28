import type { APIRoute } from 'astro';
import { renderLlmsIndex } from '~/lib/llms';
import { llmsInput } from '~/lib/llms-content';
import { getMarkdownPages } from '~/lib/markdown-pages';

export const GET: APIRoute = async () => {
  const { docs, posts } = await getMarkdownPages();
  return new Response(renderLlmsIndex(llmsInput(docs, posts)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
