/**
 * One entry per docs screen or walkthrough. `run(page, { data, seed, WEB })` brings the page to the
 * state to capture and may return a locator to capture alone; `login` names a seeded login
 * (`admin` by default, `client`, or a first name), `null` for signed out.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { glideClick, glideTo, settle, typeInto } from './lib.mjs';

/** A small long list, as a researcher might keep it: every name and company invented. */
const LONG_LIST = [
  'Full name,Company,Title,Email,City,Country,Notice period',
  'Huda Al Mansoori,Sukoon Markets,Chief Financial Officer,huda.almansoori@sukoonmarkets.example,Abu Dhabi,United Arab Emirates,3 months',
  'Marco Bianchi,Lulua Beauty,Group Finance Director,marco.bianchi@luluabeauty.example,Dubai,United Arab Emirates,6 months',
  'Reem Al Saud,Souq Express Retail,VP Finance,reem.alsaud@souqexpressretail.example,Riyadh,Saudi Arabia,3 months',
  'Arjun Kapoor,Mawared Foods,Deputy CFO,arjun.kapoor@mawaredfoods.example,Dubai,United Arab Emirates,1 month',
].join('\n');

const cfo = (seed) => seed.projects.cfo.id;
const go = async (page, WEB, path, ms = 1200) => {
  await page.goto(`${WEB}${path}`);
  await settle(page, ms);
};
const candidate = (seed, name) => seed.candidates[name].candidateId;
const dialog = (page) => page.getByRole('dialog').last();

export const SCENES = [
  // Getting started
  {
    name: 'getting-started/positions',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/positions');
      await page.getByText('Lead · Eleanor Whitfield').locator('visible=true').first().click();
      await settle(page);
    },
  },
  {
    name: 'getting-started/first-position-universe',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}/companies/universe`),
  },

  // Workspace and team
  {
    name: 'workspace/team-invite',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/team');
      await page.getByRole('button', { name: 'Invite', exact: true }).first().click();
      await dialog(page).getByLabel('Email').fill('layla.hassan@meridiansearch.example');
      await settle(page, 400);
    },
  },
  {
    name: 'workspace/clients-new',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/clients');
      await page.getByRole('button', { name: 'New client' }).click();
      await settle(page, 500);
      await page.getByPlaceholder('Search company database…').fill('Mawared');
      await settle(page, 1200);
    },
  },
  {
    name: 'workspace/settings-general',
    run: (page, { WEB }) => go(page, WEB, '/settings/general'),
  },
  {
    name: 'workspace/settings-security',
    run: (page, { WEB }) => go(page, WEB, '/settings/security'),
  },
  {
    name: 'workspace/workspace-menu',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/');
      await page
        .getByRole('button', { name: /Meridian Search Partners/ })
        .first()
        .click();
      await settle(page, 500);
    },
  },

  // Positions
  {
    name: 'positions/new-position',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/positions');
      await page.getByRole('button', { name: 'New position' }).first().click();
      await settle(page, 500);
      const form = dialog(page);
      await form.getByRole('combobox').first().fill('Halden');
      await settle(page, 900);
      await page
        .getByRole('option', { name: /Halden Consumer Group/ })
        .first()
        .click();
      await form.getByPlaceholder('e.g. Chief Financial Officer').fill('Chief Commercial Officer');
      await form.getByText('Search', { exact: true }).click();
      await settle(page, 400);
    },
  },
  {
    name: 'positions/brief-role',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}?step=brief`),
  },
  {
    name: 'positions/brief-reporting',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}?step=reporting`),
  },
  {
    name: 'positions/brief-compensation',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}?step=compensation`),
  },
  {
    name: 'positions/brief-assessment',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}?step=assessment`),
  },
  {
    name: 'positions/brief-review',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}?step=review`),
  },
  {
    name: 'positions/team-access',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}/team`),
  },
  {
    name: 'positions/templates',
    run: (page, { WEB }) => go(page, WEB, '/settings/templates'),
  },

  // Market and companies
  {
    name: 'companies/strategy',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/strategy`, 2000);
    },
  },
  {
    name: 'companies/strategy-selected',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/strategy`, 2000);
      const boxes = page.getByRole('row').getByRole('checkbox');
      for (const index of [1, 2, 3]) await boxes.nth(index).check();
      await settle(page, 500);
    },
  },
  {
    name: 'companies/universe',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}/companies/universe`),
  },
  {
    name: 'companies/company-drawer',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe`);
      await page.getByText('Alderwick Dairy', { exact: true }).first().click();
      await settle(page);
    },
  },
  {
    name: 'companies/add-company',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe`);
      await page.getByRole('button', { name: 'Create' }).click();
      await page.getByRole('menuitem', { name: /Add company/ }).click();
      await settle(page, 500);
      await page.getByLabel('Company name').fill('Mawared');
      await settle(page, 1200);
    },
  },
  {
    name: 'companies/custom-columns',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe`);
      await page.getByRole('button', { name: /Advanced/ }).click();
      await page.getByRole('menuitem', { name: /Manage custom columns/ }).click();
      await settle(page, 600);
    },
  },

  {
    name: 'companies/import-map',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe`);
      await page.getByRole('button', { name: /Advanced/ }).click();
      await page.getByRole('menuitem', { name: /Import spreadsheet/ }).click();
      await settle(page, 600);
      const file = join(mkdtempSync(join(tmpdir(), 'docs-import-')), 'halden-cfo-long-list.csv');
      writeFileSync(file, LONG_LIST);
      await page.locator('input[type=file]').setInputFiles(file);
      await settle(page, 3000);
      return dialog(page);
    },
  },

  // Executives and candidates
  {
    name: 'candidates/candidates',
    run: (page, { WEB }) => go(page, WEB, '/candidates', 1500),
  },
  {
    name: 'candidates/documents',
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Sarah Mitchell');
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe?candidate=${id}`, 1500);
      await page.getByRole('tab', { name: 'Documents' }).click();
      await settle(page);
    },
  },
  {
    name: 'candidates/pipeline',
    run: (page, { WEB, seed }) =>
      go(page, WEB, `/projects/${cfo(seed)}/companies/universe?view=pipeline`, 1500),
  },
  {
    name: 'candidates/next-action',
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Karim Aziz');
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe?candidate=${id}`, 1500);
      await page
        .getByRole('button', { name: /More actions/ })
        .first()
        .click();
      await page.getByRole('menuitem', { name: /Set next action/ }).click();
      await settle(page, 500);
      await dialog(page)
        .getByRole('combobox')
        .first()
        .fill('Arrange the client interview with Halden');
      await settle(page, 300);
    },
  },
  {
    name: 'candidates/add-executive',
    run: async (page, { WEB, seed }) => {
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe`);
      await page.getByRole('button', { name: 'Create' }).click();
      await page.getByRole('menuitem', { name: /Add executive/ }).click();
      await settle(page, 600);
      await page.getByLabel('Full name').fill('Rania Haddad');
      await page.getByLabel('Title', { exact: true }).first().fill('Group Finance Director');
      // The field's own example names a real company; a fictional employer keeps the screen invented.
      await page.getByLabel('Employer', { exact: true }).first().fill('Alderwick Dairy');
      await settle(page, 300);
    },
  },

  // Reports and dashboards
  {
    name: 'reports/report-progress',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}/reports`, 2000),
  },
  {
    name: 'reports/report-remuneration',
    run: (page, { WEB, seed }) =>
      go(page, WEB, `/projects/${cfo(seed)}/reports?chapter=comp`, 2000),
  },
  {
    name: 'reports/ranking',
    run: (page, { WEB, seed }) =>
      go(page, WEB, `/projects/${cfo(seed)}/reports?chapter=ranking`, 2000),
  },
  {
    name: 'reports/dashboard',
    run: (page, { WEB }) => go(page, WEB, '/dashboards', 2500),
  },
  {
    name: 'reports/client-view',
    login: 'client',
    run: (page, { WEB, seed }) => go(page, WEB, `/projects/${cfo(seed)}/companies/universe`, 1500),
  },

  // Meetings and assessment
  {
    name: 'meetings/assessment',
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Sarah Mitchell');
      await go(page, WEB, `/projects/${cfo(seed)}/companies/universe?candidate=${id}`, 1500);
      await page.getByRole('tab', { name: 'Assessment' }).click();
      await settle(page);
    },
  },

  // Outreach
  {
    name: 'outreach/signature',
    run: (page, { WEB }) => go(page, WEB, '/settings/signature'),
  },
  {
    name: 'outreach/log-call',
    run: async (page, { WEB, seed }) => {
      const id = candidate(seed, 'Nadia Haddad');
      await go(
        page,
        WEB,
        `/projects/${cfo(seed)}/companies/universe?candidate=${id}&tab=outreach`,
        1500,
      );
      await page.getByRole('button', { name: 'Log call' }).click();
      await settle(page, 500);
      await page.getByText('Connected', { exact: true }).locator('visible=true').first().click();
      await dialog(page)
        .getByRole('textbox')
        .last()
        .fill(
          'Open to a conversation. Six months’ notice; wants clarity on the board reporting line.',
        );
      await settle(page, 300);
    },
  },

  // Capture extension
  {
    name: 'capture/connect',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/extension/connect', 2500);
      return page.getByRole('button', { name: 'Try again' }).locator('xpath=ancestor::div[2]');
    },
  },

  // AI
  {
    name: 'ai/ai-controls',
    run: (page, { WEB }) => go(page, WEB, '/settings/data'),
  },
  {
    name: 'ai/ai-apps',
    run: (page, { WEB }) => go(page, WEB, '/settings/ai-apps'),
  },
  {
    name: 'ai/external-changes',
    run: async (page, { WEB }) => {
      await go(page, WEB, '/settings/api-keys');
      const aiApps = page.getByRole('switch', { name: 'Changes through AI apps' });
      if ((await aiApps.getAttribute('aria-checked')) !== 'true') await aiApps.click();
      await settle(page, 600);
    },
  },
];

export { glideClick, glideTo, typeInto };
