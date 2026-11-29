# Docs screens

The screenshots under `src/assets/docs/` and the walkthroughs under `public/docs-media/` are taken
from the real Uncava app running locally with fictional data. Run this by hand when the app's
screens change; nothing here is part of the website build.

Everything shown is invented: the firm Meridian Search Partners, its clients (Halden Consumer Group,
Gulf Table Group, Al Bayan Group), the 72 companies in `universe.sql` (websites on `.example`) and
every person. Never point these scripts at a real workspace.

## Run

1. Start the app from a checkout of `nextwebspark/app-lightmove` on the `e2e` profile with the `log`
   email provider (its `e2e/stack/up.sh` does this; the Postgres it expects is on port 55432). Add
   `EMAIL_MX_CHECK=false` to the API's environment: every address here is on the reserved `.example`
   domain, which receives no mail.
2. Load the universe as the app's database role, then restart the API so Strategy's counts read it:

   ```bash
   psql -h 127.0.0.1 -p 55432 -U lm_app -d lightmove -f scripts/docs-screens/universe.sql
   ```

3. Seed the workspace through the app's API. It reads emailed links from the API log
   (`API_LOG=…/api.log`) and writes the logins and ids to `seed-output.json` (gitignored):

   ```bash
   API_LOG=../app-lightmove/e2e/results/current/api.log node scripts/docs-screens/seed.mjs
   ```

4. Capture every screen and walkthrough:

   ```bash
   API_LOG=../app-lightmove/e2e/results/current/api.log node scripts/docs-screens/capture.mjs
   ```

   `capture.mjs --only reports` captures one group. Screens the local stack cannot produce — AI
   results, a connected mailbox and calendar, the Notetaker — are answered by the fixtures in
   `stubs.mjs`, shaped by the app's own types.

5. Look at every changed image before committing it.

## Format

- Screens: 1440×900 at twice the pixels, the app's dark theme, written as 1600px WebP. Pages show
  them as Markdown images with an italic caption in the same paragraph.
- Walkthroughs: a drawn cursor and click rings, H.264 MP4 at 1440px with a WebP poster taken three
  seconds before the end, once the screen has settled. Pages embed them as a `<figure class="walkthrough">` with `controls`, `preload="none"` and
  no autoplay, so nothing moves until the reader presses play.
