import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { normalizeDocsHead } from '~/lib/docs-head';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  normalizeDocsHead(route.head, context.url.pathname, route.entry.data.title);
});
