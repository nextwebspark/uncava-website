// @ts-check
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { readFileSync, readdirSync } from 'node:fs';
import { lastModifiedByPath } from './src/lib/sitemap-lastmod.ts';
import { blogListed } from './src/lib/site.ts';

/** @param {string} base @param {string} urlPrefix */
function markdownFiles(base, urlPrefix) {
  return readdirSync(base, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => ({
      path: `${urlPrefix}/${file.replace(/\.mdx?$/, '').replaceAll('\\', '/')}`,
      source: readFileSync(`${base}/${file}`, 'utf8'),
    }));
}

const lastModified = lastModifiedByPath(
  markdownFiles('./src/content/blog', '/blog'),
  markdownFiles('./src/content/docs/docs', '/docs'),
);

export default defineConfig({
  site: 'https://uncava.com',
  output: 'static',
  // One trailing-slash policy, mirrored by firebase.json (`cleanUrls: true`, `trailingSlash: false`).
  // `format: 'file'` writes /security as security.html so Firebase serves it without a redirect.
  trailingSlash: 'never',
  build: {
    format: 'file',
    // Inlined <style> would need 'unsafe-inline' in the CSP; every stylesheet stays a hashed file.
    inlineStylesheets: 'never',
  },
  redirects: {
    '/docs': '/docs/getting-started/introduction',
  },
  devToolbar: { enabled: false },
  integrations: [
    // Renders the home page's product demos to static HTML at build time; src/scripts/home.ts
    // hydrates them from a bundled module, so no island bootstrap script is ever inlined.
    preact(),
    starlight({
      title: 'Uncava Docs',
      description: 'How to run executive search mandates in Uncava.',
      favicon: '/favicon.svg',
      disable404Route: true,
      credits: false,
      titleDelimiter: '—',
      customCss: ['./src/styles/docs.css'],
      head: [{ tag: 'meta', attrs: { name: 'theme-color', content: '#08090b' } }],
      components: {
        Footer: './src/components/docs/DocsFooter.astro',
        Head: './src/components/docs/DocsHead.astro',
        Header: './src/components/docs/DocsHeader.astro',
        SkipLink: './src/components/docs/DocsSkipLink.astro',
        ThemeProvider: './src/components/docs/DocsThemeProvider.astro',
        ThemeSelect: './src/components/docs/DocsThemeSelect.astro',
      },
      sidebar: [
        {
          label: 'Getting started',
          items: [{ autogenerate: { directory: 'docs/getting-started' } }],
        },
        { label: 'Workspace and team', items: [{ autogenerate: { directory: 'docs/workspace' } }] },
        { label: 'Positions', items: [{ autogenerate: { directory: 'docs/positions' } }] },
        {
          label: 'Market and companies',
          items: [{ autogenerate: { directory: 'docs/companies' } }],
        },
        {
          label: 'Executives and candidates',
          items: [{ autogenerate: { directory: 'docs/candidates' } }],
        },
        { label: 'Outreach', items: [{ autogenerate: { directory: 'docs/outreach' } }] },
        {
          label: 'Meetings and assessment',
          items: [{ autogenerate: { directory: 'docs/meetings' } }],
        },
        {
          label: 'Reports and dashboards',
          items: [{ autogenerate: { directory: 'docs/reports' } }],
        },
        { label: 'AI in Uncava', items: [{ autogenerate: { directory: 'docs/ai' } }] },
        { label: 'Capture extension', items: [{ autogenerate: { directory: 'docs/capture' } }] },
        { label: 'Privacy and data', items: [{ autogenerate: { directory: 'docs/privacy' } }] },
        { label: 'Help', items: [{ autogenerate: { directory: 'docs/help' } }] },
        { label: 'Developers', items: [{ autogenerate: { directory: 'docs/developers' } }] },
      ],
    }),
    sitemap({
      filter: (page) =>
        !/\/(admin|404|contact\/thanks|contact\/error)(\/|$)/.test(new URL(page).pathname) &&
        !page.endsWith('/docs') &&
        (blogListed || !/^\/blog(\/|$)/.test(new URL(page).pathname)),
      serialize: (item) => {
        const date = lastModified.get(new URL(item.url).pathname);
        return date ? { ...item, lastmod: date.toISOString() } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Astro inlines small scripts under this limit; an inline script would need a CSP hash.
    build: { assetsInlineLimit: 0 },
  },
});
