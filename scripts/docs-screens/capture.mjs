/**
 * Captures every docs screen and walkthrough from a seeded local stack (see README.md).
 *
 *   node scripts/docs-screens/capture.mjs [--only <group-or-name>] [--stills]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, WEB, launchBrowser, signedInContext, screen, settle, walkthrough } from './lib.mjs';
import { SCENES } from './scenes.mjs';
import { STUBBED, STUBBED_WALKTHROUGHS } from './stubbed.mjs';
import { WALKTHROUGHS } from './walkthroughs.mjs';

const API = process.env.API ?? 'http://localhost:8080/api/v1';
const seed = JSON.parse(readFileSync(join(ROOT, 'scripts/docs-screens/seed-output.json'), 'utf8'));
const only = process.argv.includes('--only')
  ? process.argv[process.argv.indexOf('--only') + 1]
  : null;

/** Reads the seeded workspace through the API, so scenes can open records by name. */
async function lookups(login) {
  const signIn = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: login.email, password: login.password }),
  });
  const { accessToken } = await signIn.json();
  const get = async (path) => {
    const response = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  };
  const projects = await get('/projects?includeArchived=true');
  const project = (title) => {
    const found = projects.find((candidate) => candidate.positionTitle === title);
    if (!found) throw new Error(`No position titled ${title}`);
    return found;
  };
  return { get, projects, project };
}

const browser = await launchBrowser();
/** Logins by role (`admin`, `client`) and by lower-case first name (`james`, `sofia`…). */
const logins = Object.fromEntries(
  seed.logins.flatMap((login) => [
    [login.name.split(' ')[0].toLowerCase(), login],
    ...(login.role === 'ADMIN' ? [['admin', login]] : []),
    ...(login.role.startsWith('CLIENT') ? [['client', login]] : []),
  ]),
);
const admin = logins.admin;
const data = await lookups(admin);
const failures = [];

for (const scene of [...SCENES, ...STUBBED, ...WALKTHROUGHS, ...STUBBED_WALKTHROUGHS]) {
  if (only && !only.split(',').some((prefix) => scene.name.startsWith(prefix))) continue;
  if (process.argv.includes('--stills') && scene.walkthrough) continue;
  const login = scene.login === null ? {} : logins[scene.login ?? 'admin'];
  try {
    if (scene.walkthrough) {
      await walkthrough(
        browser,
        scene.name,
        { ...login, stubs: scene.stubs?.(data, seed) ?? [] },
        (page) => scene.run(page, { data, seed, WEB }),
      );
    } else {
      const { context } = await signedInContext(browser, {
        ...login,
        stubs: scene.stubs?.(data, seed) ?? [],
      });
      const page = await context.newPage();
      try {
        const target = await scene.run(page, { data, seed, WEB });
        await settle(page, 600);
        await screen(page, scene.name, target ? { target } : {});
      } catch (error) {
        if (process.env.FAILURE_DIR) {
          await page.screenshot({
            path: join(process.env.FAILURE_DIR, `${scene.name.replace('/', '-')}.png`),
          });
        }
        throw error;
      } finally {
        await context.close();
      }
    }
  } catch (error) {
    failures.push(`${scene.name}: ${error.message.split('\n')[0]}`);
    console.warn(`  FAILED  ${scene.name}`);
  }
}

await browser.close();
if (failures.length > 0) {
  console.warn(`\n${failures.length} failed:\n${failures.join('\n')}`);
  process.exitCode = 1;
}
