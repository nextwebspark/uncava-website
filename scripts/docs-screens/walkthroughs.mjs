/**
 * The animated walkthroughs: each `run` drives the real app with the drawn cursor while it is
 * recorded. They change data (a new position, a new team member…), so capture.mjs runs them after
 * every still.
 */
import { emailedLink, glideClick, glideTo, settle, typeInto } from './lib.mjs';

const cfo = (seed) => seed.projects.cfo.id;
const candidate = (seed, name) => seed.candidates[name].candidateId;
const dialog = (page) => page.getByRole('dialog').last();
const open = async (page, WEB, path, ms = 1500) => {
  await page.goto(`${WEB}${path}`);
  await settle(page, ms);
};

/** Signs a new person up and confirms their email, leaving the page on the organisation step. */
export async function signUpAndVerify(page, WEB, { name, email, password }, { slow = false } = {}) {
  await open(page, WEB, '/signup', 800);
  const field = (placeholder) => page.getByPlaceholder(placeholder, { exact: true });
  const type = slow
    ? (placeholder, text) => typeInto(page, field(placeholder), text)
    : (placeholder, text) => field(placeholder).fill(text);
  await type('Yara Haddad', name);
  await type('you@firm.com', email);
  await type('8+ characters', password);
  await type('Re-enter your password', password);
  const terms = page.getByRole('checkbox');
  if (slow) await glideClick(page, terms);
  else await terms.check();
  const next = page.getByRole('button', { name: 'Continue' });
  if (slow) await glideClick(page, next);
  else await next.click();
  await page.waitForURL(/verify-email/);
  await settle(page, slow ? 1800 : 300);
  await page.goto(await emailedLink(email, 'verify'));
  await settle(page, slow ? 1200 : 400);
  const proceed = page.getByRole('button', { name: 'Continue' });
  if (await proceed.isVisible().catch(() => false)) {
    if (slow) await glideClick(page, proceed);
    else await proceed.click();
  }
  await page.waitForURL(/signup\/workspace/);
  await settle(page, 800);
}

const stamp = () => Date.now().toString(36);

export const WALKTHROUGHS = [
  {
    name: 'getting-started/signup-organization',
    login: null,
    run: async (page, { WEB }) => {
      const email = `layla.hassan.${stamp()}@rimalsearch.example`;
      await signUpAndVerify(page, WEB, {
        name: 'Layla Hassan',
        email,
        password: 'Uncava-docs-2026',
      });
      await page.getByText('Search firm', { exact: true }).click();
      await page.getByLabel(/name/i).first().fill('Rimal Search Partners');
      await settle(page, 1200);
    },
  },
  {
    name: 'getting-started/home-setup',
    login: null,
    run: async (page, { WEB }) => {
      const email = `layla.hassan.${stamp()}@rimalsearch.example`;
      await signUpAndVerify(page, WEB, {
        name: 'Layla Hassan',
        email,
        password: 'Uncava-docs-2026',
      });
      await page.getByText('Search firm', { exact: true }).click();
      await page.getByLabel(/name/i).first().fill('Rimal Search Partners');
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.waitForURL((url) => url.pathname === '/');
      await settle(page, 2000);
    },
  },
  {
    name: 'getting-started/create-your-workspace',
    walkthrough: true,
    login: null,
    run: async (page, { WEB }) => {
      const email = `layla.hassan.${stamp()}@rimalsearch.example`;
      await signUpAndVerify(
        page,
        WEB,
        { name: 'Layla Hassan', email, password: 'Uncava-docs-2026' },
        { slow: true },
      );
      await glideClick(page, page.getByText('Search firm', { exact: true }));
      await typeInto(page, page.getByLabel(/name/i).first(), 'Rimal Search Partners');
      await glideClick(page, page.getByRole('button', { name: 'Continue' }));
      await page.waitForURL((url) => url.pathname === '/');
      await settle(page, 1500);
    },
  },
  {
    name: 'workspace/invite-your-team',
    walkthrough: true,
    run: async (page, { WEB }) => {
      await open(page, WEB, '/team');
      await glideClick(page, page.getByRole('button', { name: 'Invite', exact: true }).first());
      await typeInto(page, dialog(page).getByLabel('Email'), 'layla.hassan@meridiansearch.example');
      await glideClick(page, dialog(page).getByRole('button', { name: 'Send invite' }));
      await settle(page, 1500);
    },
  },
  {
    name: 'positions/create-a-position',
    walkthrough: true,
    run: async (page, { WEB }) => {
      await open(page, WEB, '/positions');
      await glideClick(page, page.getByRole('button', { name: 'New position' }).first());
      const form = dialog(page);
      await typeInto(page, form.getByRole('combobox').first(), 'Halden');
      await settle(page, 700);
      await glideClick(page, page.getByRole('option', { name: /Halden Consumer Group/ }).first());
      await typeInto(
        page,
        form.getByPlaceholder('e.g. Chief Financial Officer'),
        'Chief Commercial Officer',
      );
      await glideClick(page, form.getByText('Search', { exact: true }));
      await glideClick(page, form.getByRole('button', { name: 'Create position' }));
      await settle(page, 2500);
    },
  },
  {
    name: 'positions/write-the-brief',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${cfo(seed)}?step=brief`, 2000);
      for (const step of ['Reporting', 'Compensation', 'Assessment Criteria', 'Review & Publish']) {
        await glideClick(
          page,
          page.getByText(step, { exact: true }).locator('visible=true').first(),
          {
            pause: 1300,
          },
        );
      }
      await settle(page, 1500);
    },
  },
  {
    name: 'companies/filter-the-market',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${cfo(seed)}/strategy`, 2500);
      const boxes = page.getByRole('row').getByRole('checkbox');
      for (const index of [1, 2, 3]) await glideClick(page, boxes.nth(index), { pause: 350 });
      await settle(page, 600);
      await glideClick(page, page.getByRole('button', { name: 'In universe' }).last());
      await settle(page, 1800);
    },
  },
  {
    name: 'candidates/the-pipeline-board',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${cfo(seed)}/companies/universe?view=pipeline`, 2500);
      const card = page.getByText('Wei Chen', { exact: true }).first();
      const target = page.getByText('Assessment', { exact: true }).first();
      await glideTo(page, card);
      const from = await card.boundingBox();
      const to = await target.boundingBox();
      if (!from || !to) throw new Error('Card or column not found');
      await page.mouse.down();
      await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 40 });
      await page.waitForTimeout(400);
      await page.mouse.up();
      await settle(page, 2000);
    },
  },
  {
    name: 'candidates/set-next-action',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Karim Aziz');
      await open(page, WEB, `/projects/${cfo(seed)}/companies/universe?candidate=${id}`, 2000);
      await glideClick(page, page.getByRole('button', { name: /More actions/ }).first());
      await glideClick(page, page.getByRole('menuitem', { name: /Set next action/ }));
      await typeInto(
        page,
        dialog(page).getByRole('combobox').first(),
        'Arrange the client interview',
      );
      await glideClick(page, dialog(page).getByText('Tomorrow 09:00'));
      await glideClick(page, dialog(page).getByRole('button', { name: /^Save/ }).first());
      await settle(page, 1500);
    },
  },
  {
    name: 'outreach/log-a-call',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Nadia Haddad');
      await open(
        page,
        WEB,
        `/projects/${cfo(seed)}/companies/universe?candidate=${id}&tab=outreach`,
        2000,
      );
      await glideClick(page, page.getByRole('button', { name: 'Log call' }));
      await glideClick(
        page,
        page.getByText('Connected', { exact: true }).locator('visible=true').first(),
      );
      await typeInto(
        page,
        dialog(page).getByRole('textbox').last(),
        'Open to a conversation; six months’ notice.',
      );
      await glideClick(
        page,
        dialog(page)
          .getByRole('button', { name: /^(Save|Log)/ })
          .last(),
      );
      await settle(page, 1500);
    },
  },
  {
    name: 'meetings/assess-a-candidate',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Wei Chen');
      await open(page, WEB, `/projects/${cfo(seed)}/companies/universe?candidate=${id}`, 2000);
      await glideClick(page, page.getByRole('tab', { name: 'Assessment' }));
      for (const competency of [
        'Financial strategy & planning',
        'Financial strategy & planning',
        'IFRS reporting & controls',
        'Strategic leadership',
      ]) {
        await glideClick(page, page.getByRole('button', { name: `Raise ${competency}` }), {
          pause: 300,
        });
      }
      await glideClick(page, page.getByRole('button', { name: 'Save draft' }));
      await settle(page, 1500);
    },
  },
  {
    name: 'reports/the-position-report',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${cfo(seed)}/reports`, 2500);
      for (const chapter of ['Shape of the market', 'Remuneration', 'Diversity', 'Ranking']) {
        await glideClick(page, page.getByText(chapter, { exact: false }).first(), { pause: 1500 });
      }
      await settle(page, 1500);
    },
  },
  {
    name: 'reports/custom-dashboards',
    walkthrough: true,
    run: async (page, { WEB }) => {
      await open(page, WEB, '/dashboards', 2500);
      await glideClick(page, page.getByRole('button', { name: 'New dashboard' }));
      await typeInto(
        page,
        page.getByPlaceholder('e.g. Weekly client update'),
        'Monday pipeline review',
      );
      await glideClick(page, page.getByRole('button', { name: 'Create and add charts' }));
      await settle(page, 1200);
      const library = page.getByRole('button', { name: 'Add chart' }).last();
      if (await library.isVisible().catch(() => false)) await glideClick(page, library);
      await settle(page, 1000);
      await glideClick(page, page.getByRole('button', { name: /^Pipeline by stage/ }).first());
      await settle(page, 1200);
      await glideClick(page, page.getByRole('button', { name: 'Add to dashboard' }));
      await settle(page, 2000);
    },
  },
  {
    name: 'positions/add-a-team-member',
    walkthrough: true,
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${cfo(seed)}/team`, 1800);
      await glideClick(page, page.getByRole('button', { name: 'Add team member' }));
      await settle(page, 600);
      await glideClick(
        page,
        dialog(page).getByRole('button', { name: 'Add', exact: true }).first(),
      );
      await settle(page, 1500);
    },
  },
];
