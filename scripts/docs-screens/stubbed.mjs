/**
 * Screens a local stack cannot produce on its own — AI results, a connected mailbox and calendar,
 * the Notetaker — taken with the fixtures in stubs.mjs answering those API calls.
 */
/* global window -- used inside evaluate(), which runs in the page */
import { glideClick, glideTo, settle, typeInto } from './lib.mjs';
import {
  assessWithAi,
  assistant,
  bookMeeting,
  briefProvenance,
  claudeConsent,
  copilotLive,
  findExecutives,
  homeToday,
  interviewPlan,
  mailboxConnected,
  mailboxNotConnected,
  notetaker,
  seedProvenanceReceipts,
  sequenceEnrol,
} from './stubs.mjs';

const ids = (seed, name = 'Sarah Mitchell') => ({
  projectId: seed.projects.cfo.id,
  candidateId: seed.candidates[name].candidateId,
});
const open = async (page, WEB, path, ms = 1800) => {
  await page.goto(`${WEB}${path}`);
  await settle(page, ms);
};
const record = (seed, name, tab) => {
  const { projectId, candidateId } = ids(seed, name);
  return `/projects/${projectId}/companies/universe?view=table&candidate=${candidateId}${tab ? `&tab=${tab}` : ''}`;
};
const people = (seed) =>
  ['Karim Aziz', 'Nadia Haddad', 'Sarah Mitchell'].map((name) => ({
    name,
    personId: seed.candidates[name].personId,
    candidateId: seed.candidates[name].candidateId,
  }));

export const STUBBED = [
  {
    name: 'candidates/executive-record',
    stubs: () => mailboxConnected(),
    run: async (page, { WEB, seed }) => {
      const { projectId, candidateId } = ids(seed);
      await open(
        page,
        WEB,
        `/projects/${projectId}/companies/universe?candidate=${candidateId}&record=page`,
        2500,
      );
    },
  },
  {
    name: 'getting-started/home',
    stubs: (data, seed) => [
      ...mailboxConnected(),
      ...homeToday({
        projectId: seed.projects.cfo.id,
        positionTitle: 'Chief Financial Officer',
        clientName: 'Halden Consumer Group',
        people: people(seed),
      }),
    ],
    run: (page, { WEB }) => open(page, WEB, '/'),
  },
  {
    name: 'outreach/connect-mailbox',
    stubs: () => mailboxNotConnected(),
    run: (page, { WEB, seed }) => open(page, WEB, `/projects/${seed.projects.cfo.id}/outreach`),
  },
  {
    name: 'outreach/conversations',
    stubs: () => mailboxConnected(),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/outreach`, 2200);
      const first = page.getByRole('listitem').first();
      if (await first.isVisible().catch(() => false)) await first.click();
      await settle(page);
    },
  },
  {
    name: 'outreach/add-to-sequence',
    stubs: (data, seed) => [
      ...mailboxConnected(),
      ...sequenceEnrol({ projectId: seed.projects.cfo.id }),
    ],
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/companies/universe`, 2200);
      for (const name of [/Tariq Al Harthy/, /Thomas Becker/]) {
        await page.getByRole('row', { name }).getByRole('checkbox').check();
      }
      await page
        .getByRole('button', { name: /Add to sequence/ })
        .locator('visible=true')
        .first()
        .click();
      await settle(page, 900);
      await page
        .getByRole('button', { name: /^Review/ })
        .locator('visible=true')
        .first()
        .click();
      await settle(page, 2500);
    },
  },
  {
    name: 'outreach/recently-approached',
    stubs: (data, seed) => [
      ...mailboxConnected(),
      ...sequenceEnrol({ projectId: seed.projects.cfo.id }),
    ],
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/outreach`, 2200);
      await page
        .getByRole('button', { name: /Add to sequence/ })
        .locator('visible=true')
        .first()
        .click();
      await settle(page, 1200);
      return page.getByRole('dialog').last();
    },
  },
  {
    name: 'meetings/book-a-meeting',
    stubs: (data, seed) => [
      ...mailboxConnected(),
      ...bookMeeting({
        ...ids(seed, 'Nadia Haddad'),
        address: 'eleanor.whitfield@meridiansearch.example',
      }),
    ],
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Nadia Haddad', 'outreach'), 2200);
      await page
        .getByRole('button', { name: /Book a meeting/ })
        .last()
        .click();
      await settle(page, 1500);
    },
  },
  {
    name: 'meetings/notetaker-panel',
    stubs: (data, seed) => notetaker(ids(seed)),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Sarah Mitchell', 'outreach'), 2200);
      await page.getByRole('button', { name: 'Call options' }).first().click();
      await page.getByRole('menuitem', { name: /Notetaker & questions/ }).click();
      await settle(page, 1200);
    },
  },
  {
    name: 'meetings/call-changes',
    stubs: (data, seed) => notetaker(ids(seed)),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Sarah Mitchell', 'outreach'), 2200);
      await page.getByRole('button', { name: 'Call options' }).last().click();
      await page.getByRole('menuitem', { name: /Review \d+ changes/ }).click();
      await settle(page, 1500);
    },
  },
  {
    name: 'meetings/interview-plan',
    stubs: (data, seed) => [...notetaker(ids(seed)), ...interviewPlan(ids(seed))],
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Sarah Mitchell', 'outreach'), 2200);
      await page.getByRole('button', { name: 'Call options' }).first().click();
      await page.getByRole('menuitem', { name: /Notetaker & questions/ }).click();
      await settle(page, 800);
      await page.getByRole('button', { name: /Open questions/ }).click();
      await settle(page, 1500);
    },
  },
  {
    name: 'meetings/copilot',
    stubs: (data, seed) => [...notetaker({ ...ids(seed), live: true }), ...copilotLive(ids(seed))],
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Sarah Mitchell'), 2200);
      await page.getByRole('tab', { name: /Copilot/ }).click();
      await settle(page, 3000);
    },
  },
  {
    name: 'candidates/find-executives',
    stubs: (data, seed) => findExecutives({ projectId: seed.projects.cfo.id }),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/companies/universe`, 2200);
      await page.locator('button[title*="review them"]').first().click();
      await settle(page, 2500);
    },
  },
  {
    name: 'positions/read-provenance',
    stubs: (data, seed) => briefProvenance({ projectId: seed.projects.cfo.id }),
    run: async (page, { WEB, seed }) => {
      await seedProvenanceReceipts(page.context(), { projectId: seed.projects.cfo.id });
      await open(page, WEB, `/projects/${seed.projects.cfo.id}?step=brief`, 2500);
      await page.getByLabel('Read from the document').first().hover();
      await settle(page, 1000);
    },
  },
  {
    name: 'ai/assistant',
    stubs: (data, seed) => assistant({ projectId: seed.projects.cfo.id }),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/strategy`, 2500);
      await page.getByRole('button', { name: /AI Research/ }).click();
      await settle(page, 1200);
      const input = page.getByPlaceholder(/Ask for companies/);
      await input.fill('Dairy and food producers in the UAE like Alderwick Dairy');
      await input.press('Enter');
      await settle(page, 4000);
    },
  },
  {
    name: 'ai/ai-consent',
    stubs: claudeConsent,
    run: async (page, { WEB }) => {
      // The whole card is three screens tall; the boxes to tick are what the page explains.
      await page.setViewportSize({ width: 680, height: 582 });
      await open(page, WEB, '/oauth/consent?client_id=claude&redirect_uri=https%3A%2F%2Fclaude.ai');
      for (const change of ['executives', 'tasks', 'meetings'])
        await page.getByRole('checkbox', { name: `Change ${change}`, exact: true }).click();
      await page
        .getByRole('group', { name: 'What it can read and change' })
        .evaluate((rows) =>
          window.scrollTo(0, rows.getBoundingClientRect().top + window.scrollY - 36),
        );
    },
  },
];

/** Walkthroughs of the AI screens, with the same fixtures. */
export const STUBBED_WALKTHROUGHS = [
  {
    name: 'candidates/find-executives',
    walkthrough: true,
    stubs: (data, seed) =>
      findExecutives({ projectId: seed.projects.cfo.id, live: true, secondsPerCompany: 2 }),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/companies/universe`, 2200);
      const boxes = page.getByRole('row').getByRole('checkbox');
      for (const index of [1, 2, 3]) await glideClick(page, boxes.nth(index), { pause: 300 });
      await glideClick(
        page,
        page
          .getByRole('button', { name: /Find executives/ })
          .locator('visible=true')
          .first(),
      );
      await settle(page, 4000);
      await glideClick(
        page,
        page
          .getByRole('button', { name: /^Search/ })
          .locator('visible=true')
          .last(),
      );
      await page.waitForTimeout(18000);
      await glideTo(
        page,
        page
          .getByRole('button', { name: /^Add \d+ to/ })
          .locator('visible=true')
          .last(),
      );
      await settle(page, 1500);
    },
  },
  {
    name: 'meetings/assess-with-ai',
    walkthrough: true,
    stubs: (data, seed) => assessWithAi(ids(seed, 'Wei Chen')),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, record(seed, 'Wei Chen', 'assessment'), 2500);
      await glideClick(page, page.getByRole('button', { name: /Assess with AI/ }));
      await settle(page, 4000);
      await glideTo(page, page.getByRole('button', { name: 'Save draft' }));
      await settle(page, 1200);
    },
  },
  {
    name: 'ai/the-assistant',
    walkthrough: true,
    stubs: (data, seed) => assistant({ projectId: seed.projects.cfo.id }),
    run: async (page, { WEB, seed }) => {
      await open(page, WEB, `/projects/${seed.projects.cfo.id}/strategy`, 2500);
      await glideClick(page, page.getByRole('button', { name: /AI Research/ }));
      await typeInto(
        page,
        page.getByPlaceholder(/Ask for companies/),
        'Dairy producers in the UAE like Alderwick Dairy',
      );
      await page.keyboard.press('Enter');
      await settle(page, 5000);
      await glideTo(page, page.getByRole('button', { name: /Universe/ }).first());
      await settle(page, 1200);
    },
  },
];
