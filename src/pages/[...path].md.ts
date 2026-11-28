import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { renderMarkdownPage } from '~/lib/llms';
import { getMarkdownPages } from '~/lib/markdown-pages';

export const getStaticPaths = (async () => {
  const { docs, posts } = await getMarkdownPages();
  return [...docs, ...posts].map((page) => ({
    params: { path: page.path.slice(1) },
    props: { page },
  }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(renderMarkdownPage(props.page), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
