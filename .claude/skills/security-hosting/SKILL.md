---
name: security-hosting
description: Security and hosting for uncava.com — Firebase Hosting config, security headers and the Content-Security-Policy (and why /docs and /admin differ), header rule ordering, the post-build CSP audit, no secrets in the repo, Workload Identity Federation deploys and previews, pinned actions and dependency hygiene, CODEOWNERS and branch protection, DNS on Cloudflare with the proxy off. Load before touching firebase.json, .github/, deploy configuration, DNS, dependencies, or anything that adds a script, style, form target or third-party origin.
---

# Security and hosting

## Firebase Hosting (`firebase.json`)

- `public: dist`, `cleanUrls: true`, `trailingSlash: false` — must match Astro's `trailingSlash:
'never'` + `build.format: 'file'` (asserted by `tests/firebase-config.test.ts`).
- `redirects` is where every retired URL gets its 301. Redirects run before static files.
- `site: uncava-web` pins the Hosting site; `.firebaserc` names `uncava-website`, the website's own
  GCP project (org folder `shared`), kept apart from the app's `uncava-prod` so website CI can never
  deploy the app. CI still passes `--project` explicitly.

## Header rules: order is the mechanism

Every matching `headers` rule is applied in file order and a later rule replaces an earlier value for
the same header (superstatic calls `setHeader` per match; Hosting mirrors it). So:

1. `**` — the full baseline: CSP, HSTS, nosniff, `X-Frame-Options: DENY`, Referrer-Policy,
   Permissions-Policy, COOP, CORP, `Cache-Control: max-age=0, must-revalidate` (HTML).
2. Asset rules — `/_astro/**` immutable for a year (hashed names), `/og/**` a day, `/pagefind/**` an hour.
3. `/docs/**` — replaces the CSP only.
4. `/admin{,/**}` — replaces CSP, COOP, adds `X-Robots-Tag`, `no-store`. **Keep it last.**

`scripts/lib/firebase-headers.ts` implements this resolution; the tests use it to assert the effective
headers of real paths. Moving a rule above `**` silently loses it — the tests catch that.

## The CSP, and why three

- **Site:** `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self' data:`,
  `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`. Possible
  because marketing pages ship no inline script or style: `inlineStylesheets: 'never'`,
  `assetsInlineLimit: 0`, no `style=` attributes, JSON-LD only as `application/ld+json`.
- **Docs:** Starlight emits three static inline scripts (sidebar state, search shortcut; its
  theme scripts are replaced by `DocsThemeProvider`/`DocsThemeSelect`) —
  allowed by their `sha256` hashes — uses `style="--sl-…"` attributes (`style-src 'unsafe-inline'`),
  and Pagefind search runs WebAssembly (`'wasm-unsafe-eval'`).
- **Admin:** Sveltia CMS loads from unpkg (pinned + SRI), talks to `api.github.com`, previews blobs,
  needs `'unsafe-inline'` styles, and opens the OAuth popup — so COOP is `same-origin-allow-popups`
  there only. Nothing Sveltia needs is allowed anywhere else.

**`npm run check:csp` after every build** parses each page in `dist`, resolves the CSP firebase.json
will serve it with, and fails on an unhashed inline script, a cross-origin script, a style the policy
blocks, or a form posting to an origin missing from `form-action`. When a Starlight upgrade changes an
inline script it prints the new hash — review what changed, then replace the old hash.

Adding a third-party origin (analytics, a form provider, embeds) is a security decision: add it to
the narrowest rule, explain it in the PR. Consented tracking tags are declared in `providerOrigins`
(`src/lib/consent.ts`); a built page carries `data-consent-providers`, and the audit fails until
every origin those tags need is in that page's CSP (both `**` and `/docs/**`). Setting
`PUBLIC_GA4_MEASUREMENT_ID` or `PUBLIC_LINKEDIN_PARTNER_ID` therefore goes with a `firebase.json`
change in the same PR — README, "Analytics and cookie consent". Setting `PUBLIC_NEWSLETTER_FORM_ENDPOINT` requires adding
that origin to `form-action` for `**` — the audit fails until you do.

## The enquiry form (`/api/enquiry`)

The site's one server endpoint. `/contact` posts to `/api/enquiry`; `hosting.rewrites` sends that to
the `enquiry` Cloud Function (`functions/`, 2nd gen, `europe-west4`, codebase `website`), so the post
is same-origin and `form-action 'self'` holds. The region is set only in `functions/src/index.ts`; the
rewrite names none, so Hosting follows the region the function is deployed in. **Trap:** a region
pinned on the rewrite breaks every preview deploy while a region move is unreleased ("present but in
the wrong region"), because a preview deploys Hosting only. The function never stores anything: it validates,
emails the enquiry to support@uncava.com through **Resend** (the account and verified uncava.com
domain the app already uses, with the website's own sending-only key in Secret Manager as
`RESEND_API_KEY`), and answers 303 to `/contact/thanks` or `/contact/error`. Guards: POST only;
`Sec-Fetch-Site: same-origin` or an allowed `Origin` (uncava.com, www, the preview channels); a 40 KB
body cap; a honeypot field (`leave_blank`, named so no autofill fills it) answered with a silent "thanks"; a links-in-message limit;
no CR/LF in single-line fields (header injection); five posts per address per ten minutes per
instance (hashed). Logs carry the outcome only, never what was typed. No auto-reply, so the form
cannot mail a third party. It runs as `uncava-website-enquiry`, which can read that one secret.

**Public without `allUsers`.** The project sits in the org, whose `iam.managed.allowedPolicyMembers`
policy rejects any `allUsers` binding, and that constraint cannot list `allUsers` as an exception. So
the function sets no `invoker`, and its Cloud Run service runs with the invoker IAM check off
(`run.googleapis.com/invoker-iam-disabled`), which `deploy.yml` re-applies after every deploy. **Trap:**
adding `invoker: 'public'` back fails every deploy at "Unable to set the invoker". A first deploy into
a fresh org project fails the same way, because firebase-tools makes a new function public by default:
the function is created anyway, so run `gcloud run services update enquiry --no-invoker-iam-check`
once and re-run Deploy. If the org ever enforces `run.managed.requireInvokerIam`, this stops working.

Why not post to the app (beta/app.uncava.com): the app's API is one origin with its SPA and assumes a
signed-in, workspace-scoped caller; a public form there widens its surface, couples the two deploys,
and needs a cross-origin `form-action`.

Local: `functions/.secret.local` (`RESEND_API_KEY=…`) and `functions/.env.local`
(`ENQUIRY_DRY_RUN=true`), both gitignored, then
`npx firebase-tools emulators:start --only hosting,functions --project demo-uncava`.

## Secrets

None in the repository, ever: no service account keys, tokens, `.env` files (ignored). Deploys use
**Workload Identity Federation**: GitHub's OIDC token is exchanged for a short-lived credential for
the deploy service account.

Repository (or `production` environment) variables — not secrets, they are identifiers:
`GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`, and optionally
`PUBLIC_NEWSLETTER_FORM_ENDPOINT`. Workflows skip with a notice when the
first three are unset.

GCP lives in `scripts/gcp-bootstrap.sh` (idempotent, re-runnable): project `uncava-website`, Hosting
site from `hosting.site` in `firebase.json`, a `github-pool` with this repo's own provider
`uncava-website-provider` (condition `assertion.repository == 'nextwebspark/uncava-website'`), and the
`uncava-website-deployer` account with `roles/firebasehosting.admin` +
`roles/serviceusage.serviceUsageConsumer`, plus what a function deploy needs
(`cloudfunctions.admin`, `run.admin`, `artifactregistry.admin`, `serviceAccountUser` on the
enquiry runtime account only, `secretmanager.admin` on its one secret only). It also checks billing
(Blaze), creates the `RESEND_API_KEY` secret shell replicated in `europe-west4` only, and routes the
`_Default` log sink into an EU bucket (`website-logs`; the project's own `_Default` bucket is `global`
and cannot move). The org's `gcp.resourceLocations` policy allows EU locations and rejects `global`, so
anything new in the project must name an EU region. Change roles there, never in the console.

## Workflows

- `ci.yml` (PRs + main): `npm ci` (root and `functions/`), lint, format, check, the function's type
  check and bundle, test, build, CSP audit, Lighthouse CI.
- Merging to `main` deploys nothing. `release.yml` (manual, `bump: patch|minor|major`): requires the CI
  check green on `main`, computes the next `vX.Y.Z` from the latest tag, pushes the tag, publishes a
  GitHub Release, then calls `deploy.yml` with the tag. Its `tag` job is the only one with
  `contents: write` and the only checkout that keeps credentials (it pushes the tag).
- `deploy.yml` (`workflow_call` from Release, or `workflow_dispatch` to redeploy / roll back a tag):
  accepts only `vX.Y.Z`, checks out the tag, `npm run verify`, writes `dist/version.json`, WIF auth,
  `firebase-tools deploy --only hosting,functions:website --message <tag>`, smoke test (version,
  `h1`, CSP, HSTS, security.txt, a honeypot POST to `/api/enquiry` answering 303 thanks, `/admin`
  noindex). Runs in the `production` environment.
- `preview.yml` (same-repo PRs only — forks never get OIDC): build, preview channel `pr-<n>` for 7 days,
  sticky comment with the URL.
- Every third-party action is pinned to a full commit SHA with its version in a comment; Dependabot
  updates both. `firebase-tools` is pinned in the `npx` call — bump it deliberately.
- `permissions:` default to `contents: read`; jobs add only `id-token: write` / `pull-requests: write`.
- `actions/checkout` uses `persist-credentials: false`.

## Dependencies

- Exact versions in `package.json`; `npm ci` in CI. Dependabot groups weekly updates (astro, styling,
  tooling, everything else, actions).
- Before merging an update: CI green, and for Astro/Starlight a look at the CSP audit output and the
  docs pages.
- `npm audit`: current advisories are in dev-only `@lhci/cli` transitive dependencies and in `satori`'s
  `fflate` (build-time only, never shipped). Reassess on each update.

## Ownership and branch protection

`CODEOWNERS` routes everything to `@nextwebspark`, and names the sensitive paths explicitly
(`.github/`, `firebase.json`, `astro.config.*`, layouts, components, `public/admin/`). Expected
protection on `main`: pull request required, one code-owner approval, required status check
`CI / Lint, check, test, build, Lighthouse`, branches up to date, no force pushes, no deletions,
signed commits recommended. CMS editors merge through the same rules.

## DNS (Cloudflare, proxy off)

Firebase Hosting provisions and renews the TLS certificate itself and must see requests directly:

- Add `uncava.com` and `www.uncava.com` as custom domains in the Firebase console; add the records it
  gives (A/AAAA or TXT + A) in Cloudflare with **Proxy status: DNS only** (grey cloud).
- Make `www` redirect to the apex in the Firebase console.
- A proxied (orange) record breaks certificate issuance and doubles caching with conflicting headers.
- HSTS includes `preload`: submit to hstspreload.org only once every subdomain serves HTTPS.
