/**
 * Shared helpers for capturing the docs screens from a running Uncava stack seeded by seed.mjs.
 * Screens are taken at 1440×900, twice the pixels, and written as 1600px WebP under
 * src/assets/docs; walkthroughs are recorded with a drawn cursor and written as MP4 + poster under
 * public/docs-media. Run by hand (see README.md); nothing here is part of the build.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const WEB = process.env.WEB ?? 'http://localhost:5173';
export const VIEWPORT = { width: 1440, height: 900 };
const SCREEN_WIDTH = 1600;
const VIDEO_WIDTH = 1440;

/**
 * Drawn in the page so it is captured by the screenshot and the video alike: an arrow that follows
 * every mouse event, and a ring that pulses where a click lands.
 */
const CURSOR_SCRIPT = `
(() => {
  if (window.__docsCursor) return;
  window.__docsCursor = true;
  const install = () => {
    const arrow = document.createElement('div');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.6 1.4 3.9 7.1-2.6 1.4-3.9-7.1L4.9 19z" fill="#fff" stroke="#08090b" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(arrow.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647',
      pointerEvents: 'none', transform: 'translate(-200px,-200px)', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.35))' });
    document.documentElement.appendChild(arrow);
    const place = (e) => { arrow.style.transform = 'translate(' + (e.clientX - 4) + 'px,' + (e.clientY - 2) + 'px)'; };
    window.addEventListener('mousemove', place, true);
    window.addEventListener('mousedown', (e) => {
      place(e);
      const ring = document.createElement('div');
      Object.assign(ring.style, { position: 'fixed', left: (e.clientX - 18) + 'px', top: (e.clientY - 18) + 'px',
        width: '36px', height: '36px', borderRadius: '50%', border: '3px solid #6e79f2', background: 'rgba(110,121,242,.25)',
        zIndex: '2147483646', pointerEvents: 'none', transition: 'transform .45s ease-out, opacity .45s ease-out' });
      document.documentElement.appendChild(ring);
      requestAnimationFrame(() => { ring.style.transform = 'scale(1.8)'; ring.style.opacity = '0'; });
      setTimeout(() => ring.remove(), 600);
    }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
})();
`;

export async function launchBrowser() {
  return chromium.launch();
}

/**
 * A signed-in context. `stubs` answers chosen API routes the local stack cannot (AI, calendar…).
 * Sign-in happens in its own context and is handed over as cookies, so a recording holds only the
 * walkthrough.
 */
export async function signedInContext(browser, { email, password, stubs = [], video = false }) {
  const options = {
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    locale: 'en-GB',
  };
  if (email) {
    const login = await browser.newContext(options);
    await signIn(login, email, password);
    options.storageState = await login.storageState();
    await login.close();
  }
  const videoDir = video ? mkdtempSync(join(tmpdir(), 'docs-video-')) : null;
  if (videoDir) options.recordVideo = { dir: videoDir, size: VIEWPORT };
  const context = await browser.newContext(options);
  context.setDefaultTimeout(12000);
  await installStubs(context, stubs);
  return { context, videoDir };
}

export async function installStubs(context, stubs) {
  for (const stub of stubs) {
    await context.route(stub.match, async (route) => {
      const request = route.request();
      if (stub.method && request.method() !== stub.method) return route.fallback();
      const body = typeof stub.body === 'function' ? await stub.body(request, route) : stub.body;
      if (body === undefined) return route.fallback();
      // A string is sent as it is (an event stream); anything else as JSON.
      await route
        .fulfill({
          status: stub.status ?? 200,
          contentType:
            stub.contentType ?? (typeof body === 'string' ? 'text/plain' : 'application/json'),
          body: typeof body === 'string' ? body : JSON.stringify(body),
        })
        .catch(() => {});
    });
  }
}

export async function signIn(context, email, password) {
  const page = await context.newPage();
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Work email').fill(email);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.close();
}

export async function settle(page, ms = 900) {
  // The app holds a live connection open for updates, so the network is never idle for long.
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(ms);
}

/** The local stack's own address would read as a broken link to a reader; show the product's instead. */
export async function showProductAddress(page) {
  /* global document, NodeFilter -- this function runs inside the page */
  await page.evaluate(() => {
    const local = /https?:\/\/localhost:\d+|localhost:\d+/g;
    const product = 'beta.uncava.com';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (local.test(node.nodeValue ?? ''))
        node.nodeValue = node.nodeValue.replace(local, `https://${product}`);
    }
    for (const field of document.querySelectorAll('input, textarea')) {
      if (local.test(field.value)) field.value = field.value.replace(local, product);
    }
  });
}

/** Writes `src/assets/docs/<name>.webp` from the page, or from one element when `target` is given. */
export async function screen(page, name, { target, clip } = {}) {
  await showProductAddress(page);
  const buffer = target
    ? await target.screenshot({ animations: 'disabled' })
    : await page.screenshot({ animations: 'disabled', ...(clip ? { clip } : {}) });
  const file = join(ROOT, 'src/assets/docs', `${name}.webp`);
  mkdirSync(dirname(file), { recursive: true });
  const image = sharp(buffer);
  const { width = SCREEN_WIDTH } = await image.metadata();
  await image
    .resize({ width: Math.min(SCREEN_WIDTH, width), withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(file);
  console.warn(`  screen  ${name}`);
  return file;
}

/** Moves the drawn cursor to an element in visible steps, then clicks it. */
export async function glideClick(page, locator, { pause = 450 } = {}) {
  await glideTo(page, locator);
  await page.waitForTimeout(pause);
  await locator.click();
  await page.waitForTimeout(pause);
}

export async function glideTo(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error('Nothing to move to');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 28 });
}

/** Types like a person, so the walkthrough shows the words arriving. */
export async function typeInto(page, locator, text) {
  await glideClick(page, locator, { pause: 250 });
  await locator.pressSequentially(text, { delay: 55 });
  await page.waitForTimeout(300);
}

/**
 * Records `script(page)` in a fresh signed-in context with the drawn cursor, then writes
 * `public/docs-media/<name>.mp4` and its poster (`<name>.webp`, the last frame).
 */
export async function walkthrough(browser, name, login, script) {
  const { context, videoDir } = await signedInContext(browser, { ...login, video: true });
  await context.addInitScript(CURSOR_SCRIPT);
  const page = await context.newPage();
  try {
    await script(page);
    await page.waitForTimeout(1200);
  } finally {
    await context.close();
  }
  const [recording] = readdirSync(videoDir).filter((file) => file.endsWith('.webm'));
  const out = join(ROOT, 'public/docs-media', `${name}.mp4`);
  mkdirSync(dirname(out), { recursive: true });
  const raw = join(videoDir, recording);
  // The first moment is a blank page before the first navigation; trimming it starts on the screen.
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-ss',
    '0.8',
    '-i',
    raw,
    '-vf',
    `scale=${VIDEO_WIDTH}:-2:flags=lanczos,fps=24`,
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '26',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    out,
  ]);
  const posterPng = join(videoDir, 'poster.png');
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-sseof',
    '-0.6',
    '-i',
    raw,
    '-frames:v',
    '1',
    posterPng,
  ]);
  await sharp(posterPng)
    .resize({ width: VIDEO_WIDTH })
    .webp({ quality: 80 })
    .toFile(out.replace(/\.mp4$/, '.webp'));
  rmSync(videoDir, { recursive: true, force: true });
  console.warn(`  video   ${name}`);
}

/** Where the app's `log` email provider prints, as `e2e/stack/up.sh` lays it out beside this repo. */
const API_LOG = process.env.API_LOG ?? join(ROOT, '../app-lightmove/e2e/results/current/api.log');

/** The newest `…/auth/<kind>?token=` link the `log` email provider printed for `address`. */
export async function emailedLink(address, kind = 'verify', { tries = 20 } = {}) {
  const { readFileSync } = await import('node:fs');
  for (let attempt = 0; attempt < tries; attempt += 1) {
    let mine = false;
    let link = null;
    for (const line of readFileSync(API_LOG, 'utf8').split('\n')) {
      if (line.includes('To:')) mine = line.includes(address);
      const match = mine && line.match(new RegExp(`https?://\\S+/auth/${kind}\\?token=[\\w%.~-]+`));
      if (match) link = match[0];
    }
    if (link) return link;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`No ${kind} link for ${address}`);
}

/** Hides the drawn cursor, for a still taken in the middle of a walkthrough. */
export async function withoutCursor(page, work) {
  await page.mouse.move(-50, -50);
  return work();
}
