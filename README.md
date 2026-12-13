# uncava.com

The public website, blog and documentation for **Uncava** — executive search and talent mapping.
The application lives at [app.uncava.com](https://app.uncava.com) in a separate repository.

Proprietary. © Uncava. All rights reserved.

## Stack

- [Astro](https://astro.build) — static output, TypeScript `strictest`
- [Starlight](https://starlight.astro.build) — documentation under `/docs`, with Pagefind search
- [Tailwind CSS v4](https://tailwindcss.com) via `@tailwindcss/vite`; tokens in `src/styles/theme.css`
- Geist and JetBrains Mono, self-hosted via Fontsource
- Build-time Open Graph images with Satori + Sharp
- [Sveltia CMS](https://sveltiacms.app) at `/admin` for non-technical editors
- Firebase Hosting; GitHub Actions for CI, deploys and preview channels
- Vitest, ESLint, Prettier, `astro check`, Lighthouse CI

Design source of truth: `design/*.dc.html`. Brand assets: `brand/`.

## Local development

Requires Node 24 (see `.nvmrc`) and npm 11.

```bash
nvm use
npm ci
npm run dev        # http://localhost:4321
```

| Command                           | What it does                                     |
| --------------------------------- | ------------------------------------------------ |
| `npm run dev`                     | Dev server with hot reload (drafts visible)      |
| `npm run build`                   | Static build into `dist/`                        |
| `npm run preview`                 | Serve `dist/` locally                            |
| `npm run check`                   | `astro check` and `tsc`                          |
| `npm run lint` / `npm run format` | ESLint / Prettier (write)                        |
| `npm test`                        | Vitest                                           |
| `npm run check:csp`               | Audit `dist/` against the CSP in `firebase.json` |
| `npm run verify`                  | Everything CI runs except Lighthouse             |
| `npm run lhci`                    | Lighthouse CI against `dist/` (needs Chrome)     |

Optional build-time environment variables (copy into `.env`, never commit it):

| Variable                          | Effect                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PUBLIC_DEMO_FORM_ENDPOINT`       | The `/contact` form posts here. Unset: the form shows the contact email instead of a submit button. Add the endpoint's origin to `form-action` in `firebase.json`. |
| `PUBLIC_NEWSLETTER_FORM_ENDPOINT` | The blog's newsletter form posts here. Unset: a placeholder is shown. Same `form-action` rule.                                                                     |
| `PUBLIC_GA4_MEASUREMENT_ID`       | Google Analytics 4 (`G-…`), loaded only after a visitor allows analytics. Unset: no banner. See [Analytics and cookie consent](#analytics-and-cookie-consent).     |
| `PUBLIC_LINKEDIN_PARTNER_ID`      | LinkedIn Insight Tag, loaded only after a visitor allows marketing. Unset: no banner. Same section.                                                                |

## Analytics and cookie consent

The site ships no tracking and no cookie banner until a tool's ID is set at build time. Setting
`PUBLIC_GA4_MEASUREMENT_ID` and/or `PUBLIC_LINKEDIN_PARTNER_ID` turns on, on every page and the docs:

- a banner with **Accept all** and **Reject all** side by side in one style, and **Choose cookies**;
- a Cookie settings dialog (per category, nothing pre-ticked), reopened from **Cookie settings** in
  every footer;
- tags that load only after consent (Google runs in Consent Mode v2 with ad signals denied, Google
  signals off, cookies capped at 13 months); withdrawing deletes their uncava.com cookies and reloads;
- Global Privacy Control treated as "Reject all" with no banner; the choice kept in `uncava-consent`
  for six months, and asked again when a tool is added;
- the Cookie notice's "On uncava.com" section, generated from the same configuration.

To turn a tool on:

1. Add its origins to the CSP for `**` **and** `/docs/**` in `firebase.json` (`npm run check:csp`
   fails and names each missing one until you do):
   - Google Analytics: `script-src https://www.googletagmanager.com`;
     `connect-src https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com`;
     `img-src https://*.google-analytics.com https://*.googletagmanager.com`.
   - LinkedIn: `script-src https://snap.licdn.com`; `connect-src https://px.ads.linkedin.com`;
     `img-src https://px.ads.linkedin.com`.
2. Set the variable in the `production` environment's variables (previews never get it, so test
   traffic stays out of the numbers).
3. Update the Privacy policy with the tool as a recipient, its legal basis (consent) and the
   transfer to the US, and have counsel review it with the Cookie notice.
4. Release. In GA4 mark `page_view` on `/contact/thanks` as a key event; in LinkedIn Campaign
   Manager, add a URL conversion for `/contact/thanks`.

## Editing content

Editors don't need a local setup.

1. Open **https://uncava.com/admin** and sign in with GitHub. Your GitHub account needs write access to
   `nextwebspark/uncava-website`.
2. Choose **Blog posts**, **Authors**, or a **Docs** section. Create or edit an entry.
3. **Save** opens a pull request (editorial workflow). A preview link is posted on it.
4. When it's reviewed, set it to **Ready** and **Publish**. The merge deploys the site.

Rules for images, alt text and fields are shown in the editor as hints. Developers: the CMS config and
the content schemas must change together — see `.claude/skills/content-cms/SKILL.md`.

### OAuth for Sveltia CMS

GitHub sign-in in the CMS goes through a small relay, the
[Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth), deployed as the Cloudflare
Worker `sveltia-cms-auth` at `https://sveltia-cms-auth.uncava-site.workers.dev` (the `nextwebspark`
Cloudflare account). It is `backend.base_url` in `public/admin/config.yml`, and its origin is in the
`/admin` `connect-src` in `firebase.json`, because the CMS refreshes expiring tokens through it.

- **GitHub App:** "Uncava CMS sign-in", owned by `nextwebspark`, installed on this repository only,
  with Contents and Pull requests read and write. User tokens expire after 8 hours and refresh
  automatically. Its callback is `<worker>/callback`.
- **Worker variables:** `GITHUB_CLIENT_ID` (the app's Client ID), `ALLOWED_DOMAINS=uncava.com`, and the
  encrypted secret `GITHUB_CLIENT_SECRET`, which lives only in Cloudflare.
- **Redeploy or rotate:** clone the authenticator, then
  `npx wrangler deploy --var ALLOWED_DOMAINS:uncava.com --var GITHUB_CLIENT_ID:<client id>`; rotate the
  secret in the GitHub App and run `npx wrangler secret put GITHUB_CLIENT_SECRET`.
- A preview channel's `/admin` cannot sign in with GitHub (only `uncava.com` is allowed); use
  **Sign In Using Access Token** with a fine-grained token there.

## Deploying

Merging to `main` deploys nothing — CI proves the site is releasable and stops there. Production changes
only through a release. Same-repository pull requests still get a 7-day preview channel from
`preview.yml`.

### Cutting a release

GitHub → Actions → **Release** → Run workflow, choosing `patch`, `minor` or `major`.

1. It refuses unless CI is green on the tip of `main` (`force` overrides).
2. It takes the latest `vX.Y.Z` tag, bumps the chosen part (the first release is `v0.1.0`), pushes the
   tag and publishes a GitHub Release whose notes are the merged pull requests since the last one.
3. It calls **Deploy** with that tag: `npm run verify` on the tag, `firebase deploy --only hosting` with
   the version as the release message, then a smoke test against the live site.

The tag is the version; `package.json` is not bumped. What is live is always one request away:
`https://uncava.com/version.json` → `{"version","commit","deployedAt"}`.

### Redeploying or rolling back

GitHub → Actions → **Deploy** → Run workflow with an existing tag, e.g. `v0.3.0`. It rebuilds that tag
and ships it; no new version is cut. For an instant rollback without a rebuild, use Firebase console →
Hosting → release history → **Rollback**, then redeploy the tag so `version.json` agrees.

### One-time Google Cloud setup

The site lives in its own GCP project, `uncava-website` (org folder `shared`, billed), apart from the
app's `uncava-prod`; the organisation allows EU locations only. Its Hosting site is `uncava-web`
(`hosting.site` in `firebase.json`; the id `uncava-website` belongs to the retired site in the old
project), deployed by a keyless Workload Identity Federation identity. Everything after the project
itself is created by
one idempotent, re-runnable script:

```bash
gcloud auth login
./scripts/gcp-bootstrap.sh   # GCP_PROJECT / GITHUB_REPO override the defaults
```

It enables the APIs, adds Firebase to the project, creates the Hosting site, the
`uncava-website-deployer` service account (`roles/firebasehosting.admin` and
`roles/serviceusage.serviceUsageConsumer` only) and a WIF provider pinned to this repository, then
prints the `gh variable set` commands for `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`,
`FIREBASE_PROJECT_ID` and, once the domain is connected, `PUBLIC_BASE_URL`. No secrets are needed.
Until those variables are set, Deploy and Preview skip with a notice.

By hand, once: the `production` environment (required reviewer, deployments from `main` only) and a tag
ruleset on `v*` blocking update and deletion.

### Domains and DNS (Cloudflare)

1. In the Firebase console → Hosting → **Add custom domain**, add `uncava.com`, then `www.uncava.com`
   set to redirect to `uncava.com`.
2. In Cloudflare DNS, create exactly the records Firebase shows (TXT for verification, then A/AAAA).
3. Set every one of them to **DNS only (proxy off, grey cloud)**. Firebase issues the TLS certificate
   and serves the security headers; Cloudflare's proxy would block certificate issuance and override
   caching.
4. Wait for Firebase to report the certificate as active before relying on HSTS preload.

## Branch protection

`main` is expected to require: a pull request, one approval from a code owner (`.github/CODEOWNERS`),
the `CI` status check passing, branches up to date before merge, and no force pushes or deletions.
Content edits from the CMS follow the same rules.

## Repository layout

See `CLAUDE.md` for the layout table, invariants and conventions, and `.claude/skills/` for the detail
behind each area.

## Security

See [SECURITY.md](SECURITY.md).
