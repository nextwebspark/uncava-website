---
name: astro-site
description: How the uncava.com Astro site is built — stack, directory layout, component and layout conventions, content collections, the zero-JS islands policy, images, Tailwind v4 tokens, the trailing-slash policy, Starlight under /docs, and how to add a page. Load before creating or changing any page, component, layout, content collection, image, or astro.config / Tailwind setup.
---

# Astro site

## Stack

Astro (static output, `strictest` TypeScript), Starlight mounted at `/docs`, Tailwind CSS v4 through
`@tailwindcss/vite`, self-hosted Geist / JetBrains Mono (`@fontsource-variable/*`) and Montserrat 200 for the wordmark
only (`@fontsource/montserrat`, both Latin files preloaded in `BaseLayout`), Vitest, ESLint flat
config, Prettier. Exact versions are pinned in `package.json`; Node comes from `.nvmrc`.

## Where things go

- `src/pages/` — routes only. A page file composes components and passes metadata; it holds no
  styling beyond layout utilities.
- `src/components/site/` — used on every page (header, footer, `BrandMark`, `BrandLockup`,
  `ButtonLink`, `Icon`). `home/`, `blog/`, `docs/` — used by one area. `seo/` — head output.
- `src/layouts/BaseLayout.astro` — every non-docs page. It owns `<html>`, fonts, favicons, `<Seo>`,
  header, `<main id="main">` and footer. Props: SEO props + `theme` (`dark`, the home
  artboard's pages | `reading`, the blog vocabulary in ink colours, the default) + `themeSwitch`
  (blog only: adds the light/dark toggle and `public/theme-init.js`) + `headerOverlay` (home only:
  the header sits over the hero). Dark pages import `~/styles/home.css`
  through the components they use (`components/home/*`, `components/marketing/*`).
- `src/lib/` — pure, framework-free TypeScript with tests beside it. Anything testable goes here, not
  in a component.

## Components

- One component, one job, an explicit `interface Props`. Destructure with defaults.
- Pass `class` through `class:list` for placement; never let a caller restyle internals.
- Decorative product mock-ups (`home/*Card`, `illustrations/*`) are `aria-hidden="true"`. Their text
  still must pass contrast — Lighthouse checks it regardless.
- Data that a component loops over lives at the top of its frontmatter as a typed array.

## Islands policy: zero JS by default

Every page ships no JavaScript unless a feature is impossible without it. The mobile nav is a
`<details>` element, not a script. Before adding one: can CSS, `<details>`, a link or a form do it?
If not, use a processed `<script>` (bundled to `/_astro/*.js`). Scripts today: `CopyLinkButton`
(progressive enhancement), the contact form's `?topic=` preselect, the home page's demos, the
blog and docs light/dark toggle (`ThemeToggle` + `public/theme-init.js`), and the cookie consent
banner (`CookieConsent`, on the site and through the docs' `SkipLink` override; rendered only when a
tracking ID is set, see `src/lib/consent.ts`).

**The home demos are Preact components rendered at build time.** `HeroScenes`, `UncoverDemo`,
`FeatureShowcase` and `SearchStages` (`.tsx` in `components/home/`) render to static HTML with no
`client:*` directive — so Astro emits no island bootstrap, which would be an inline script — and sit
in a `data-island` element. `src/scripts/home.ts`, a processed script, hydrates them and starts the
scroll storytelling. Pages that reuse a demo section import `~/scripts/home` too.

**Trap: no `style` attribute, ever, including from JSX.** The CSP blocks it in the HTML. Static
values are literal Tailwind classes (`left-[7%]`), SVG attributes, or classes; values only known at
run time go through `runtimeStyle()` (a ref that sets them via the CSSOM, which the CSP allows).

**Trap:** Astro inlines small processed scripts under Vite's `assetsInlineLimit`; an inline script
violates the CSP. `astro.config.mjs` sets `vite.build.assetsInlineLimit: 0` and
`build.inlineStylesheets: 'never'` for this reason. Never use `is:inline` except for JSON-LD and `<script is:inline src="/theme-init.js">`
(a same-origin file, not inline code: it must block rendering to apply a stored light choice before
first paint, which a bundled module script cannot).

## Content collections

Defined in `src/content.config.ts`; schemas live in `src/lib/content-schemas.ts` so they can be tested
without Astro's virtual modules (`image` and the author `reference` are injected).

- `blog` — `src/content/blog/<slug>.md`. The file name is the URL slug.
- `authors` — `src/content/authors/<id>.json`, referenced from a post's `author`.
- `docs` — Starlight's collection. Files live in `src/content/docs/docs/<group>/<page>.md` so they
  route under `/docs`. There is no base-path option; the extra `docs/` folder is the mechanism.

Posts are read through `src/lib/content.ts` (`getPublishedPosts`, `getAuthor`, `minutesToRead`), which
drops drafts in production builds. Never call `getCollection('blog')` directly in a page.

Changing a schema means changing `public/admin/config.yml` in the same commit — load `content-cms`.

## Images

- Content images go in `src/assets/` and render through `astro:assets` `<Image>` with explicit
  `widths` and `sizes`. `public/` is only for files that need a fixed URL (favicons, `og-image.png`).
- The LCP image (post cover, featured post) gets `loading="eager"` and `fetchpriority="high"`;
  everything else stays lazy.
- Every content image has meaningful alt text; purely decorative images get `alt=""`.

## Tailwind v4 tokens

Tokens live once in `src/styles/theme.css` inside `@theme` and are imported by both `global.css` (site)
and `docs.css` (Starlight). Use `bg-ink`, `text-text-2`, `text-accent-deep`, `tracking-display`,
`eyebrow`, `wordmark`, `container-page`. Tailwind scans the whole repo, so `design/` and `brand/` are
excluded with `@source not` — keep that when adding CSS entry points.

## Trailing-slash policy

`trailingSlash: 'never'` + `build.format: 'file'` (so `/security` builds `security.html`), matched by
`firebase.json` `cleanUrls: true` + `trailingSlash: false`. `tests/firebase-config.test.ts` asserts
both sides agree. Internal links are written without a trailing slash: `/blog`, not `/blog/`.

## Starlight

- Overrides in `src/components/docs/` (`DocsHead`, `DocsHeader`,
  `DocsThemeProvider` and `DocsThemeSelect`, which replace Starlight's OS-following theme with the
  site's dark default and shared toggle), registered in
  `astro.config.mjs`. Import Starlight parts from `@astrojs/starlight/components/*.astro`, not from
  `virtual:starlight/*` — the virtual modules don't typecheck in user code.
- Sidebar groups use `{ label, items: [{ autogenerate: { directory } }] }`; the old
  `{ label, autogenerate }` form was removed in Starlight 0.39.
- Starlight's own 404 is disabled; `src/pages/404.astro` serves every route.
- Ordered lists in docs render as numbered steps (`docs.css`); asides `:::note` and `:::caution` are
  the design's accent and signal callouts.

## Adding a page

1. Read its artboard in `design/`. No artboard → ask, or reuse the home page vocabulary and say so.
2. Add its metadata to `src/lib/pages.ts` (the OG image route picks it up automatically).
3. Create `src/pages/<name>.astro` with `BaseLayout`, spreading the metadata and passing `jsonLd`.
4. Add it to navigation in `src/lib/site.ts` if the design shows it there.
5. Run the `seo` checklist, then `npm run verify`.
