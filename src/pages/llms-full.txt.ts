import type { APIRoute } from 'astro';
import { renderLlmsFull } from '~/lib/llms';
import { llmsFullSections, llmsInput } from '~/lib/llms-content';
import { getMarkdownPages } from '~/lib/markdown-pages';

export const GET: APIRoute = async () => {
  const { docs, posts } = await getMarkdownPages();
  return new Response(renderLlmsFull({ ...llmsInput(docs, posts), sections: llmsFullSections }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
