#!/usr/bin/env node
// Fills a running local Uncava (LightMove) stack with the fictional "Meridian Search Partners" dataset the
// documentation screenshots are taken from. Every person, company and figure is invented.
//
//   API_LOG=/path/to/api.log node scripts/docs-screens/seed.mjs
//
// Needs: the API on the e2e profile with the `log` email provider (links are read from API_LOG) and
// EMAIL_MX_CHECK=false, since every address here is on a reserved `.example` domain with no MX records;
// Postgres reachable as a superuser (PG_URL); universe.sql loaded. Re-runnable: everything is looked up
// before it is created, so a second run tops up what is missing rather than duplicating it.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = process.env.API ?? 'http://localhost:8080/api/v1';
const API_LOG = process.env.API_LOG;
const PG_URL = process.env.PG_URL ?? 'postgresql://postgres@127.0.0.1:55432/lightmove';
const PASSWORD = process.env.SEED_PASSWORD ?? 'Uncava-docs-2026';
const OUTPUT = join(dirname(fileURLToPath(import.meta.url)), 'seed-output.json');

if (!API_LOG) {
  console.error('Set API_LOG to the API log file: emailed links are read from it.');
  process.exit(1);
}

const STAFF_DOMAIN = 'meridiansearch.example';
const DAY = 86_400_000;
const now = Date.now();
const at = (days, hour = 9) => {
  const d = new Date(now + days * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};

// ---------------------------------------------------------------------------------------------- the cast

const STAFF = {
  eleanor: {
    name: 'Eleanor Whitfield',
    title: 'Managing Partner',
    local: 'eleanor.whitfield',
    role: 'ADMIN',
  },
  james: { name: 'James Okafor', title: 'Partner', local: 'james.okafor', role: 'MEMBER' },
  sofia: { name: 'Sofia Marchetti', title: 'Principal', local: 'sofia.marchetti', role: 'MEMBER' },
  daniel: { name: 'Daniel Reyes', title: 'Researcher', local: 'daniel.reyes', role: 'MEMBER' },
  priya: { name: 'Priya Nair', title: 'Researcher', local: 'priya.nair', role: 'MEMBER' },
};
const OUTSTANDING_INVITE = { local: 'tom.ashby', role: 'MEMBER' };

const CLIENTS = {
  halden: {
    apolloAccountId: 'docs0001',
    sector: 'Consumer goods',
    hqCountry: 'United Arab Emirates',
    domain: 'haldenconsumergroup.example',
  },
  gulfTable: {
    apolloAccountId: 'docs0002',
    sector: 'Retail',
    hqCountry: 'Saudi Arabia',
    domain: 'gulftablegroup.example',
  },
  alBayan: {
    apolloAccountId: 'docs0015',
    sector: 'Consumer goods',
    hqCountry: 'United Arab Emirates',
    domain: 'albayangroup.example',
  },
};
const CONTACTS = {
  margaret: {
    client: 'halden',
    name: 'Margaret Lindqvist',
    position: 'Chief People Officer',
    local: 'margaret.lindqvist',
    accept: true,
  },
  robert: {
    client: 'halden',
    name: 'Robert Hale',
    position: 'Chief Executive Officer',
    local: 'robert.hale',
    accept: false,
  },
  amira: {
    client: 'gulfTable',
    name: 'Amira Saleh',
    position: 'HR Director',
    local: 'amira.saleh',
    accept: false,
  },
};

const emailOf = (local, domain = STAFF_DOMAIN) => `${local}@${domain}`;
const contactEmail = (contact) => emailOf(contact.local, CLIENTS[contact.client].domain);

// ---------------------------------------------------------------------------------------------- plumbing

class ApiError extends Error {
  constructor(method, path, status, body) {
    super(
      `${method} ${path} -> ${status} ${typeof body === 'string' ? body : JSON.stringify(body)}`.slice(
        0,
        900,
      ),
    );
    this.status = status;
    this.body = body;
  }
}

async function http(token, method, path, body, { form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(API + path, { method, headers, body: payload });
  const text = await response.text();
  let parsed = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // a non-JSON body is kept as text
  }
  if (!response.ok) throw new ApiError(method, path, response.status, parsed);
  return parsed;
}

const sql = (query) => execFileSync('psql', [PG_URL, '-Atqc', query], { encoding: 'utf8' }).trim();
const sqlRows = (query) =>
  sql(query)
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('|'));
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The newest emailed link of a kind to an address, the way e2e/api/lib.sh `link_for` reads it. */
async function emailedToken(address, kind) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let mine = false;
    let token = null;
    for (const line of readFileSync(API_LOG, 'utf8').split('\n')) {
      if (line.includes('To:')) {
        mine = line.includes(address);
        continue;
      }
      const match = mine && line.match(new RegExp(`/auth/${kind}\\?token=([A-Za-z0-9_%.~-]+)`));
      if (match) token = match[1];
    }
    if (token) return token;
    await sleep(200);
  }
  throw new Error(`No ${kind} link for ${address} in ${API_LOG}`);
}

const sessions = new Map();

/** A fresh-enough access token for a seeded account; null when it cannot sign in (yet). */
async function tokenFor(key, email) {
  const held = sessions.get(key);
  // An access token lives fifteen minutes; refreshing needs the cookie and CSRF pair, signing in again does not.
  if (held && Date.now() - held.at < 8 * 60_000) return held.token;
  try {
    const { accessToken } = await http(null, 'POST', '/auth/login', { email, password: PASSWORD });
    sessions.set(key, { token: accessToken, at: Date.now() });
    return accessToken;
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return null;
    throw error;
  }
}

const addressOf = (key) => (STAFF[key] ? emailOf(STAFF[key].local) : contactEmail(CONTACTS[key]));
const as = async (key) => {
  const token = await tokenFor(key, addressOf(key));
  if (!token) throw new Error(`Cannot log in as ${key}`);
  return {
    get: (path) => http(token, 'GET', path),
    post: (path, body) => http(token, 'POST', path, body),
    put: (path, body) => http(token, 'PUT', path, body),
    patch: (path, body) => http(token, 'PATCH', path, body),
    del: (path) => http(token, 'DELETE', path),
    upload: (path, form) => http(token, 'POST', path, undefined, { form }),
  };
};

const step = (label) => console.log(`\n== ${label}`);
const skipped = [];
const skip = (item, why) => {
  skipped.push({ item, why });
  console.log(`  SKIP ${item}: ${why}`);
};

// ---------------------------------------------------------------------------------------------- people

async function seedWorkspace() {
  step('Founder and workspace');
  const founder = STAFF.eleanor;
  if (!(await tokenFor('eleanor', addressOf('eleanor')))) {
    await http(null, 'POST', '/auth/signup', {
      fullName: founder.name,
      email: addressOf('eleanor'),
      password: PASSWORD,
      termsAccepted: true,
    });
    await http(null, 'POST', '/auth/verify', {
      token: await emailedToken(addressOf('eleanor'), 'verify'),
    });
  }
  let me = await http(await tokenFor('eleanor', addressOf('eleanor')), 'GET', '/auth/me');
  if (!me.workspaces?.length) {
    const token = await tokenFor('eleanor', addressOf('eleanor'));
    await http(token, 'POST', '/onboarding/workspace', {
      name: 'Meridian Search Partners',
      mode: 'AGENCY',
      dpaAccepted: true,
    });
    sessions.delete('eleanor'); // a token minted before the workspace carries no wsId
  }
  const admin = await as('eleanor');
  me = await admin.get('/auth/me');
  console.log(`  workspace ${me.workspaces[0].id}`);
  return me;
}

async function seedStaff() {
  step('Staff');
  const admin = await as('eleanor');
  const members = await admin.get('/members');
  const memberList = members.members ?? members;
  const memberEmails = new Set(
    memberList.map((m) => (m.email ?? m.user?.email ?? '').toLowerCase()),
  );
  const pending = await admin.get('/invitations');
  const pendingList = pending.invitations ?? pending;
  const pendingEmails = new Set(pendingList.map((i) => i.email.toLowerCase()));
  for (const [key, person] of Object.entries(STAFF)) {
    if (key === 'eleanor' || memberEmails.has(emailOf(person.local))) continue;
    {
      if (!pendingEmails.has(emailOf(person.local))) {
        await admin.post('/invitations', [{ email: emailOf(person.local), role: person.role }]);
      }
      const token = await emailedToken(emailOf(person.local), 'accept-invite');
      await http(null, 'POST', '/onboarding/accept-invitation-signup', {
        token,
        fullName: person.name,
        password: PASSWORD,
        termsAccepted: true,
      });
      console.log(`  ${person.name} joined`);
    }
  }
  if (!pendingEmails.has(emailOf(OUTSTANDING_INVITE.local))) {
    await admin.post('/invitations', [
      { email: emailOf(OUTSTANDING_INVITE.local), role: OUTSTANDING_INVITE.role },
    ]);
  }

  for (const [key, person] of Object.entries(STAFF)) {
    const session = await as(key);
    await session.patch('/auth/me', {
      fullName: person.name,
      title: person.title,
      timezone: 'Asia/Dubai',
      locale: 'en',
      linkedinUrl: `https://www.linkedin.com/in/${person.local.replace('.', '-')}-example`,
      phone: key === 'eleanor' ? '+971 4 555 0142' : null,
    });
  }

  const roster = (await admin.get('/members')).members ?? (await admin.get('/members'));
  const ids = {};
  for (const [key, person] of Object.entries(STAFF)) {
    const member = roster.find((m) => (m.fullName ?? m.name ?? m.user?.fullName) === person.name);
    if (!member) throw new Error(`No member row for ${person.name}: ${JSON.stringify(roster[0])}`);
    ids[key] = { memberId: member.id ?? member.memberId, userId: member.userId ?? member.user?.id };
  }
  console.log(`  ${Object.keys(ids).length} staff, Tom Ashby invited`);
  return ids;
}

async function seedClients() {
  step('Clients and client contacts');
  const admin = await as('eleanor');
  const listed = await admin.get('/clients');
  const existing = listed.clients ?? listed;
  const clients = {};
  for (const [key, client] of Object.entries(CLIENTS)) {
    let row = existing.find(
      (c) =>
        c.apolloAccountId === client.apolloAccountId ||
        c.company?.apolloAccountId === client.apolloAccountId,
    );
    if (!row) {
      row = await admin.post('/clients', {
        company: { apolloAccountId: client.apolloAccountId },
        sector: client.sector,
        hqCountry: client.hqCountry,
      });
    }
    clients[key] = row.id;
  }

  const contacts = {};
  for (const [key, contact] of Object.entries(CONTACTS)) {
    const clientId = clients[contact.client];
    const detail = await admin.get(`/clients/${clientId}`);
    const reps = detail.representatives ?? [];
    let rep = reps.find((r) => (r.email ?? '').toLowerCase() === contactEmail(contact));
    if (!rep) {
      rep = await admin.post(`/clients/${clientId}/representatives`, {
        fullName: contact.name,
        position: contact.position,
        email: contactEmail(contact),
      });
    }
    contacts[key] = rep.id;
    if (contact.accept && !(await tokenFor(key, contactEmail(contact)))) {
      const token = await emailedToken(contactEmail(contact), 'accept-invite');
      await http(null, 'POST', '/onboarding/accept-invitation-signup', {
        token,
        fullName: contact.name,
        password: PASSWORD,
        termsAccepted: true,
      });
      console.log(`  ${contact.name} accepted`);
    }
    if (contact.accept) {
      await (
        await as(key)
      ).patch('/auth/me', {
        fullName: contact.name,
        title: contact.position,
        timezone: 'Asia/Dubai',
        locale: 'en',
      });
    }
  }
  console.log(`  ${Object.keys(clients).length} clients, ${Object.keys(contacts).length} contacts`);
  return { clients, contacts };
}

// ---------------------------------------------------------------------------------------------- positions

async function findOrCreateProject(session, { clientId, positionTitle, ...rest }) {
  const projects = await session.get('/projects?includeArchived=true');
  const list = projects.projects ?? projects;
  const found = list.find((p) => p.positionTitle === positionTitle && p.clientId === clientId);
  if (found) return found;
  return session.post('/projects', { clientId, positionTitle, ...rest });
}

async function seat(session, projectId, memberId, role) {
  await session.put(`/projects/${projectId}/members/${memberId}`, { role });
}

const uuid = () => crypto.randomUUID();

async function seedCfoBrief(lead, projectId) {
  const brief = `/projects/${projectId}/position`;
  await lead.put(`${brief}/details`, {
    roleTitle: 'Chief Financial Officer',
    department: 'Group Finance',
    locationCity: 'Dubai',
    locationCountry: 'United Arab Emirates',
    employmentType: 'FULL_TIME_PERMANENT',
    seniority: 'C_SUITE',
    responsibilities: [
      { text: 'Own the group P&L, balance sheet and cash across 40 markets' },
      { text: 'Lead the annual budget, the three-year plan and the monthly forecast cycle' },
      { text: 'Prepare the group for a possible listing on the Dubai Financial Market' },
      { text: 'Lead treasury, tax, risk and internal audit, and the relationships with lenders' },
      { text: 'Partner the CEO and the board on M&A, capital allocation and portfolio choices' },
      { text: 'Build and develop a finance team of 120 across the region' },
    ],
    narrative:
      'Halden is looking for a CFO who has run finance for a multi-country consumer business and can take a family-owned group through the governance and reporting discipline a listing demands. The ideal candidate has led a regional finance function of comparable scale, has hands-on experience of IFRS reporting, treasury and M&A, and is credible in front of a board and the market. Experience in FMCG, food or retail in the GCC is strongly preferred, and Arabic is an advantage.',
  });
  await lead.put(`${brief}/context`, {
    mandateReason: 'SUCCESSION',
    businessDriver: 'The current CFO retires in Q2 2027 after fourteen years with the group.',
    strategicPriorities: [
      { name: 'IPO readiness', selected: true },
      { name: 'Capital discipline', selected: true },
      { name: 'Finance transformation', selected: true },
      { name: 'M&A integration', selected: false },
    ],
    confidential: true,
    internalContext:
      'The incumbent is not yet aware the search has started. Approach discreetly; no mention of Halden until the second conversation.',
  });
  const ceo = uuid();
  const seatNode = uuid();
  await lead.put(`${brief}/reporting`, {
    orgChart: [
      {
        nodeId: ceo,
        parentNodeId: null,
        title: 'Chief Executive Officer',
        name: 'Robert Hale',
        mandateSeat: false,
      },
      {
        nodeId: uuid(),
        parentNodeId: ceo,
        title: 'Chief Operating Officer',
        name: 'Hamdan Al Falasi',
        mandateSeat: false,
      },
      {
        nodeId: uuid(),
        parentNodeId: ceo,
        title: 'Chief People Officer',
        name: 'Margaret Lindqvist',
        mandateSeat: false,
      },
      { nodeId: seatNode, parentNodeId: ceo, title: null, name: null, mandateSeat: true },
      {
        nodeId: uuid(),
        parentNodeId: seatNode,
        title: 'Group Financial Controller',
        name: null,
        mandateSeat: false,
      },
      {
        nodeId: uuid(),
        parentNodeId: seatNode,
        title: 'Director of FP&A',
        name: null,
        mandateSeat: false,
      },
      {
        nodeId: uuid(),
        parentNodeId: seatNode,
        title: 'Group Treasurer',
        name: null,
        mandateSeat: false,
      },
      {
        nodeId: uuid(),
        parentNodeId: seatNode,
        title: 'Head of Tax',
        name: null,
        mandateSeat: false,
      },
    ],
    teamSize: '4 direct reports, 120 in the function',
    noticeValue: 6,
    noticeUnit: 'MONTHS',
  });
  await lead.put(`${brief}/compensation`, {
    currency: 'AED',
    salaryMin: 1_400_000,
    salaryMax: 1_750_000,
    baseSalaryMode: 'ANNUAL',
    bonusValue: 50,
    bonusBasis: 'PERCENT_OF_BASE',
    incentiveType: 'RSU',
    incentiveAmount: 1_000_000,
    incentiveVesting: '3-year cliff vesting',
    benefits: [
      { name: 'Housing allowance', amount: 35_000, frequency: 'MONTHLY' },
      { name: 'Car allowance', amount: 6_000, frequency: 'MONTHLY' },
      { name: 'Schooling allowance', amount: 120_000, frequency: 'YEARLY' },
      { name: 'Private medical for the family', frequency: 'YEARLY' },
    ],
  });
  await lead.put(`${brief}/criteria`, {
    criteria: [
      {
        text: 'CFO or Group Finance Director of a multi-country business with revenue above AED 3bn',
        mode: 'REQUIRED',
      },
      {
        text: 'Has led IFRS group reporting and an external audit as the accountable executive',
        mode: 'REQUIRED',
      },
      {
        text: 'Experience of an IPO, a bond issue or a listed-company reporting cycle',
        mode: 'PREFERRED',
      },
    ],
  });
  await lead.put(`${brief}/competencies`, {
    technical: [
      {
        name: 'Financial strategy & planning',
        description: 'Builds the plan the business runs on and holds it to it.',
        weight: 30,
      },
      {
        name: 'IFRS reporting & controls',
        description: 'Clean, timely group reporting and a control environment an auditor trusts.',
        weight: 25,
      },
      {
        name: 'Treasury & capital markets',
        description: 'Funding, liquidity and the conversations with banks and investors.',
        weight: 25,
      },
      {
        name: 'M&A and integration',
        description: 'Has bought, sold or integrated businesses and knows where value leaks.',
        weight: 20,
      },
    ],
    behavioural: [
      {
        name: 'Strategic leadership',
        description: 'Sets direction for the function and shapes the group strategy with the CEO.',
        weight: 30,
      },
      {
        name: 'Board presence',
        description: 'Credible, concise and trusted in front of a board and a family shareholder.',
        weight: 25,
      },
      {
        name: 'Team building',
        description: 'Hires well, develops successors and keeps a large team engaged.',
        weight: 25,
      },
      {
        name: 'Change leadership',
        description: 'Takes people through a transformation without losing the business.',
        weight: 20,
      },
    ],
    technicalShare: 60,
  });
  await lead.post(`${brief}/publish`);
}

async function seedCooBrief(lead, projectId) {
  const brief = `/projects/${projectId}/position`;
  await lead.put(`${brief}/details`, {
    roleTitle: 'Chief Operating Officer',
    department: 'Operations',
    locationCity: 'Riyadh',
    locationCountry: 'Saudi Arabia',
    employmentType: 'FULL_TIME_PERMANENT',
    seniority: 'C_SUITE',
    responsibilities: [
      { text: 'Run store operations, supply chain and logistics across 340 stores' },
      { text: 'Deliver the new distribution centre in Jeddah on time and on budget' },
      { text: 'Lift availability and cut shrink across the estate' },
    ],
    narrative:
      'A market map of operations leaders in GCC grocery and food retail, ahead of a possible COO search in 2027.',
  });
  await lead.put(`${brief}/context`, {
    mandateReason: 'GROWTH_EXPANSION',
    businessDriver: 'Gulf Table is doubling its store count in Saudi Arabia over three years.',
    strategicPriorities: [
      { name: 'Supply chain resilience', selected: true },
      { name: 'Store expansion', selected: true },
    ],
    confidential: false,
    internalContext: '',
  });
}

// ---------------------------------------------------------------------------------------------- companies

function universeRow(apolloAccountId) {
  const [row] =
    sqlRows(`SELECT company_name, company_city, company_country, website FROM app_lm_apollo_companies
                         WHERE apollo_account_id = ${quote(apolloAccountId)}`);
  if (!row) throw new Error(`${apolloAccountId} is not in the universe — load universe.sql first`);
  const [name, city, country, website] = row;
  return { name, city, country, domain: website.replace(/^https?:\/\/(www\.)?/, '') };
}

async function triageRows(session, projectId) {
  const rows = [];
  for (const status of ['inUniverse', 'shortlisted', 'declined']) {
    const page = await session.get(`/projects/${projectId}/triage?status=${status}&size=200`);
    rows.push(...page.companies);
  }
  return rows;
}

async function fileCompanies(session, projectId, { inUniverse, declined, typed = [] }) {
  await session.post(`/projects/${projectId}/triage/bulk`, {
    apolloAccountIds: inUniverse,
    status: 'inUniverse',
  });
  if (declined.length)
    await session.post(`/projects/${projectId}/triage/bulk`, {
      apolloAccountIds: declined,
      status: 'declined',
    });
  let rows = await triageRows(session, projectId);
  for (const company of typed) {
    if (!rows.some((r) => r.companyName === company.companyName)) {
      await session.post(`/projects/${projectId}/triage/capture`, { source: 'manual', ...company });
    }
  }
  rows = await triageRows(session, projectId);
  const byKey = {};
  for (const row of rows) byKey[row.apolloAccountId ?? row.companyName] = row.id;
  return byKey;
}

// ---------------------------------------------------------------------------------------------- executives

const UAE = 'United Arab Emirates';
const slug = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z ]/g, '')
    .trim()
    .replace(/ +/g, '-');

// Statuses are the default pipeline's keys (V227): identified | contacted callArranged engaged | interested
// interviewBeingArranged interviewArranged recommended withdrew | shortlisted presentedAwaitingFeedback | references.
const CFO_EXECUTIVES = [
  {
    name: 'Sarah Mitchell',
    at: 'docs0003',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'female',
    nationality: 'British',
    years: 22,
    status: 'shortlisted',
    by: 'eleanor',
    base: 1_650_000,
    bonus: 700_000,
    phone: '+971 50 214 7781',
    career: [
      ['Alderwick Dairy', 'Chief Financial Officer', '2019 – present'],
      ['Coastline FMCG', 'Group Financial Controller', '2014 – 2019'],
      ['Harbourline Advisory', 'Audit Senior Manager', '2004 – 2014'],
    ],
    tags: ['Ex-Big Four', 'Board-ready'],
    board: true,
    owner: 'eleanor',
    expect: { base: 1_800_000, mobility: 'region', from: '3 months' },
  },
  {
    name: 'Daniel Weber',
    at: 'docs0010',
    title: 'Group Finance Director',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'German',
    years: 19,
    status: 'presentedAwaitingFeedback',
    by: 'eleanor',
    base: 1_550_000,
    bonus: 600_000,
    phone: '+971 55 318 4402',
    career: [
      ['Marina Trading Group', 'Group Finance Director', '2020 – present'],
      ['Rhein Consumer AG', 'Divisional CFO', '2013 – 2020'],
    ],
    tags: ['Open to relocate', 'Board-ready'],
    board: true,
    owner: 'james',
  },
  {
    name: 'Karim Aziz',
    at: 'docs0005',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Lebanese',
    years: 20,
    status: 'recommended',
    by: 'eleanor',
    currency: 'SAR',
    base: 1_500_000,
    bonus: 650_000,
    phone: '+966 55 902 1136',
    career: [
      ['Sahara Dairy Group', 'Chief Financial Officer', '2018 – present'],
      ['Crescent Food Industries', 'VP Finance', '2012 – 2018'],
      ['Cedar Assurance Partners', 'Senior Manager, Audit', '2005 – 2012'],
    ],
    tags: ['Ex-Big Four', 'Board-ready'],
    board: true,
    owner: 'eleanor',
  },
  {
    name: 'Nadia Haddad',
    at: 'docs0007',
    title: 'Deputy CFO',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Jordanian',
    years: 16,
    status: 'interviewArranged',
    by: 'sofia',
    currency: 'SAR',
    base: 1_050_000,
    bonus: 300_000,
    career: [
      ['Wahat Food Holding', 'Deputy CFO', '2021 – present'],
      ['Najd Harvest Foods', 'Director of FP&A', '2015 – 2021'],
    ],
    tags: ['Open to relocate'],
    board: false,
    owner: 'sofia',
  },
  {
    name: 'Priya Raman',
    at: 'docs0006',
    title: 'VP Finance',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Indian',
    years: 18,
    status: 'references',
    by: 'sofia',
    base: 1_200_000,
    bonus: 360_000,
    phone: '+971 52 667 0915',
    career: [
      ['Coastline FMCG', 'VP Finance', '2019 – present'],
      ['Khor Food Industries', 'Head of Group Reporting', '2012 – 2019'],
    ],
    tags: ['Ex-Big Four'],
    board: false,
    owner: 'eleanor',
    expect: { base: 1_500_000, mobility: 'country', from: 'February 2027' },
  },
  {
    name: 'Wei Chen',
    at: 'docs0014',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Singaporean',
    years: 17,
    status: 'callArranged',
    by: 'sofia',
    base: 1_300_000,
    bonus: 450_000,
    career: [
      ['Ghaf Dairy', 'Chief Financial Officer', '2020 – present'],
      ['Straits Consumer Holdings', 'Finance Director', '2014 – 2020'],
    ],
    tags: ['Open to relocate'],
    board: false,
  },
  {
    name: 'Faisal Al Mansoori',
    at: 'docs0018',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Emirati',
    years: 21,
    status: 'contacted',
    by: 'sofia',
    base: 1_700_000,
    bonus: 650_000,
    phone: '+971 50 771 2290',
    career: [
      ['Khor Food Industries', 'Chief Financial Officer', '2017 – present'],
      ['Emirates Holding Partners', 'Finance Director', '2009 – 2017'],
    ],
    tags: ['Board-ready'],
    board: true,
  },
  {
    name: 'Mariam Al Suwaidi',
    at: 'docs0018',
    title: 'Finance Director',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Emirati',
    years: 13,
    status: 'identified',
    by: 'daniel',
    base: 950_000,
    bonus: 220_000,
    career: [['Khor Food Industries', 'Finance Director', '2022 – present']],
    tags: [],
    board: false,
  },
  {
    name: 'Abdullah Al Qahtani',
    at: 'docs0004',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Saudi',
    years: 19,
    status: 'identified',
    by: 'daniel',
    currency: 'SAR',
    base: 1_450_000,
    career: [['Al Noor Beverages', 'Chief Financial Officer', '2019 – present']],
    tags: ['Board-ready'],
    board: true,
  },
  {
    name: 'Hessa Al Mazrouei',
    at: 'docs0003',
    title: 'Group Financial Controller',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Emirati',
    years: 12,
    status: 'engaged',
    by: 'daniel',
    base: 820_000,
    bonus: 160_000,
    tags: [],
    board: false,
  },
  {
    name: 'Omar Khalil',
    at: 'docs0012',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Egyptian',
    years: 23,
    status: 'notInterested',
    exit: 'Compensation',
    exitNote: 'Package is already above the band; would need AED 2.1m base to move.',
    by: 'sofia',
    currency: 'SAR',
    base: 1_900_000,
    bonus: 800_000,
    tags: [],
    board: true,
  },
  {
    name: 'Rania Nasser',
    at: 'docs0004',
    title: 'Head of FP&A',
    seniority: 'N-2',
    gender: 'female',
    nationality: 'Palestinian',
    years: 11,
    status: 'withdrew',
    exit: 'Another offer',
    exitNote: 'Accepted a CFO role at a listed retailer in Jeddah.',
    by: 'daniel',
    currency: 'SAR',
    base: 780_000,
    tags: ['Open to relocate'],
    board: false,
  },
  {
    name: 'Khalid Al Otaibi',
    at: 'docs0005',
    title: 'VP Finance',
    seniority: 'N-1',
    gender: 'male',
    nationality: 'Saudi',
    years: 15,
    status: 'unresponsive',
    by: 'daniel',
    currency: 'SAR',
    base: 980_000,
    tags: [],
    board: false,
    hidden: true,
  },
  {
    name: 'James Thornton',
    at: 'typed:Ashcombe & Rowe Holdings',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'British',
    years: 24,
    status: 'identified',
    by: 'eleanor',
    base: 1_600_000,
    bonus: 500_000,
    tags: ['Ex-Big Four', 'Board-ready'],
    board: true,
  },
  {
    name: 'Vikram Menon',
    at: 'docs0018',
    title: 'Group Finance Director',
    seniority: 'N-1',
    gender: 'male',
    nationality: 'Indian',
    years: 18,
    status: 'contacted',
    by: 'sofia',
    base: 1_100_000,
    bonus: 280_000,
    tags: ['Ex-Big Four'],
    board: false,
  },
  {
    name: 'Lina Saab',
    at: 'docs0012',
    title: 'Deputy CFO',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Lebanese',
    years: 15,
    status: 'interested',
    by: 'sofia',
    currency: 'SAR',
    base: 1_000_000,
    bonus: 250_000,
    tags: ['Open to relocate'],
    board: false,
  },
  {
    name: 'Tariq Al Harthy',
    at: 'docs0016',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Omani',
    years: 20,
    status: 'identified',
    by: 'daniel',
    base: 1_150_000,
    tags: [],
    board: true,
  },
  {
    name: 'Fatima Al Kuwari',
    at: 'docs0011',
    title: 'VP Finance',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Qatari',
    years: 14,
    status: 'callArranged',
    by: 'sofia',
    base: 1_050_000,
    bonus: 260_000,
    phone: '+974 5512 8834',
    tags: [],
    board: false,
  },
  {
    name: 'Matteo Bellandi',
    at: 'docs0013',
    title: 'Divisional CFO',
    seniority: 'N-1',
    years: 17,
    status: 'identified',
    by: 'daniel',
    currency: 'SAR',
    base: 1_000_000,
    tags: ['Open to relocate'],
    board: false,
    hidden: true,
  },
  {
    name: 'Sophie Laurent',
    at: 'docs0010',
    title: 'Finance Director',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'French',
    years: 14,
    status: 'contacted',
    by: 'sofia',
    base: 980_000,
    bonus: 240_000,
    tags: [],
    board: false,
  },
  {
    name: 'Yousef Al Mutairi',
    at: 'docs0017',
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Kuwaiti',
    years: 18,
    status: 'identified',
    by: 'daniel',
    base: 1_250_000,
    tags: [],
    board: false,
  },
  {
    name: 'Ali Hasan Juma',
    at: 'docs0025',
    title: 'Group Finance Director',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Bahraini',
    years: 19,
    status: 'interviewBeingArranged',
    by: 'eleanor',
    base: 1_200_000,
    bonus: 400_000,
    tags: ['Board-ready'],
    board: true,
  },
  {
    name: 'Ritu Sharma',
    at: 'docs0027',
    title: 'Group Treasurer',
    seniority: 'N-1',
    gender: 'female',
    years: 13,
    status: 'identified',
    by: 'daniel',
    base: 900_000,
    tags: [],
    board: false,
  },
  {
    name: 'Saeed Al Ketbi',
    at: 'docs0023',
    title: 'Deputy CFO',
    seniority: 'N-1',
    gender: 'male',
    nationality: 'Emirati',
    years: 16,
    status: 'engaged',
    by: 'sofia',
    currency: 'SAR',
    base: 1_050_000,
    bonus: 300_000,
    tags: [],
    board: false,
  },
  {
    name: 'Elena Petrova',
    at: 'docs0014',
    title: 'VP Finance',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Bulgarian',
    years: 15,
    status: 'identified',
    by: 'daniel',
    base: 940_000,
    tags: ['Open to relocate'],
    board: false,
  },
  {
    name: 'Thomas Becker',
    at: 'docs0023',
    title: 'Divisional CFO',
    seniority: 'N-1',
    gender: 'male',
    years: 18,
    status: 'identified',
    by: 'daniel',
    currency: 'SAR',
    base: 1_000_000,
    tags: [],
    board: false,
  },
  {
    name: 'Aisha Rahman',
    at: 'docs0027',
    title: 'Head of Finance Transformation',
    seniority: 'N-2',
    gender: 'female',
    nationality: 'British',
    years: 12,
    status: 'identified',
    by: 'daniel',
    base: 820_000,
    tags: ['Ex-Big Four'],
    board: false,
  },
  {
    name: "Joseph D'Souza",
    at: 'docs0006',
    title: 'Group Financial Controller',
    seniority: 'N-1',
    gender: 'male',
    nationality: 'Indian',
    years: 16,
    status: 'contacted',
    by: 'sofia',
    base: 860_000,
    bonus: 170_000,
    tags: [],
    board: false,
  },
];

const COO_EXECUTIVES = [
  {
    name: 'Hamad Al Shehhi',
    at: 'docs0044',
    title: 'Chief Operating Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Emirati',
    status: 'identified',
    by: 'priya',
  },
  {
    name: 'Reem Al Dossary',
    at: 'docs0044',
    title: 'VP Store Operations',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Saudi',
    status: 'identified',
    by: 'priya',
  },
  {
    name: 'Marcus Lindgren',
    at: 'docs0047',
    title: 'Chief Operating Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Swedish',
    status: 'contacted',
    by: 'james',
  },
  {
    name: 'Sanjay Pillai',
    at: 'docs0047',
    title: 'Supply Chain Director',
    seniority: 'N-1',
    gender: 'male',
    nationality: 'Indian',
    status: 'identified',
    by: 'priya',
  },
  {
    name: 'Noura Al Hajri',
    at: 'docs0041',
    title: 'Chief Operating Officer',
    seniority: 'C-Suite',
    gender: 'female',
    nationality: 'Qatari',
    status: 'identified',
    by: 'priya',
  },
  {
    name: 'George Haddad',
    at: 'docs0050',
    title: 'Chief Operating Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Lebanese',
    status: 'engaged',
    by: 'james',
  },
  {
    name: 'Layla Farouk',
    at: 'docs0046',
    title: 'Operations Director',
    seniority: 'N-1',
    gender: 'female',
    nationality: 'Egyptian',
    status: 'identified',
    by: 'priya',
  },
  {
    name: 'Ben Carter',
    at: 'docs0042',
    title: 'Chief Operating Officer',
    seniority: 'C-Suite',
    gender: 'male',
    nationality: 'Australian',
    status: 'identified',
    by: 'priya',
  },
];

function executivePayload(exec, triageCompanyId, company) {
  const [first, ...rest] = exec.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z ]/g, '')
    .split(' ');
  const email = `${first}.${rest.join('')}@${company.domain}`;
  const currency = exec.currency ?? 'AED';
  const payload = {
    triageCompanyId,
    fullName: exec.name,
    title: exec.title,
    seniority: exec.seniority,
    locationCity: exec.city ?? company.city,
    locationCountry: exec.country ?? company.country,
    nationality: exec.nationality,
    gender: exec.gender,
    yearsExperience: exec.years,
    linkedinUrl: `https://www.linkedin.com/in/${slug(exec.name)}-example`,
    emails: [{ value: email, kind: 'work' }],
    phones: exec.phone ? [{ value: exec.phone }] : undefined,
    languages: [
      'English',
      ...([
        'Emirati',
        'Saudi',
        'Lebanese',
        'Jordanian',
        'Egyptian',
        'Palestinian',
        'Omani',
        'Qatari',
        'Kuwaiti',
        'Bahraini',
      ].includes(exec.nationality)
        ? ['Arabic']
        : []),
    ],
    career: (exec.career ?? [[company.name, exec.title, '2020 – present']]).map(
      ([c, t, period]) => ({ company: c, title: t, period, location: company.city }),
    ),
  };
  if (exec.base) {
    payload.compensation = {
      currency,
      baseSalary: exec.base,
      bonus: exec.bonus,
      noticePeriod: exec.seniority === 'C-Suite' ? '6 months' : '3 months',
      allowanceLines: [{ label: 'Housing', amount: Math.round((exec.base * 0.25) / 1000) * 1000 }],
      longTermIncentiveTypes: exec.seniority === 'C-Suite' ? ['rsus'] : undefined,
      expectations: exec.expect
        ? {
            expectedBaseSalary: exec.expect.base,
            mobility: exec.expect.mobility,
            availableFrom: exec.expect.from,
          }
        : undefined,
    };
  }
  return payload;
}

async function seedExecutives(projectId, companyIds, executives) {
  const admin = await as('eleanor');
  const reasons = await admin.get(`/projects/${projectId}/candidates/exit-reasons`);
  const reasonList = reasons.reasons ?? reasons.exitReasons ?? reasons;
  const held = new Map(
    (await admin.get(`/projects/${projectId}/candidates?size=200`)).candidates.map((c) => [
      c.fullName,
      c,
    ]),
  );
  const created = {};
  for (const exec of executives) {
    let row = held.get(exec.name);
    if (!row) {
      const companyKey = exec.at.startsWith('typed:') ? exec.at.slice(6) : exec.at;
      const company = exec.at.startsWith('typed:')
        ? {
            name: companyKey,
            city: 'Dubai',
            country: UAE,
            domain: `${slug(companyKey).replace(/-/g, '')}.example`,
          }
        : universeRow(exec.at);
      const session = await as(exec.by);
      row = await session.post(
        `/projects/${projectId}/candidates`,
        executivePayload(exec, companyIds[companyKey], company),
      );
    }
    if (row.status !== exec.status) {
      const reason = exec.exit && findReason(reasonList, exec.exit);
      if (exec.exit && !reason)
        skip(`exit reason "${exec.exit}"`, 'not in the workspace catalogue');
      row = await (
        await as(exec.by)
      ).patch(`/projects/${projectId}/candidates/${row.id}`, {
        status: exec.status,
        reasonId: reason?.id,
        note: reason ? exec.exitNote : undefined,
      });
    }
    created[exec.name] = row;
  }
  return created;
}

function findReason(catalogue, label) {
  const all = [];
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') {
      if (node.id && node.label) all.push(node);
      Object.values(node).forEach(walk);
    }
  };
  walk(catalogue);
  return all.find((r) => r.label.toLowerCase() === label.toLowerCase());
}

// ---------------------------------------------------------------------------------------------- run

async function seedPositions(staff, clients, contacts) {
  step('Positions');
  const eleanor = await as('eleanor');
  const james = await as('james');
  const sofia = await as('sofia');

  const cfo = await findOrCreateProject(eleanor, {
    clientId: clients.halden,
    positionTitle: 'Chief Financial Officer',
    projectType: 'SEARCH',
    startDate: '2026-10-05',
    deliveryDate: '2027-01-29',
    targetDate: '2027-04-01',
  });
  await seat(eleanor, cfo.id, staff.james.memberId, 'LEAD');
  await seat(eleanor, cfo.id, staff.sofia.memberId, 'RESEARCHER');
  await seat(eleanor, cfo.id, staff.daniel.memberId, 'RESEARCHER');
  await attachContact(eleanor, cfo.id, contacts.margaret);
  await seedCfoBrief(eleanor, cfo.id);

  const coo = await findOrCreateProject(james, {
    clientId: clients.gulfTable,
    positionTitle: 'Chief Operating Officer',
    projectType: 'MAPPING',
    startDate: '2026-11-02',
    deliveryDate: '2027-02-12',
  });
  await seat(james, coo.id, staff.priya.memberId, 'RESEARCHER');
  await seedCooBrief(james, coo.id);

  const hr = await findOrCreateProject(sofia, {
    clientId: clients.alBayan,
    positionTitle: 'Group HR Director',
    projectType: 'SEARCH',
    startDate: '2026-11-23',
    deliveryDate: '2027-03-05',
  });

  const supply = await findOrCreateProject(james, {
    clientId: clients.gulfTable,
    positionTitle: 'Head of Supply Chain',
    projectType: 'SEARCH',
    startDate: '2026-03-02',
    deliveryDate: '2026-06-26',
  });
  if (!supply.archivedAt && supply.status !== 'ARCHIVED') {
    await james.post(`/projects/${supply.id}/archive`, { confirmName: 'Head of Supply Chain' });
  }
  console.log(`  CFO ${cfo.id}\n  COO ${coo.id}\n  HRD ${hr.id}\n  archived ${supply.id}`);
  return { cfo: cfo.id, coo: coo.id, hr: hr.id, archived: supply.id };
}

async function attachContact(session, projectId, representativeId) {
  try {
    await session.post(`/projects/${projectId}/representatives`, { representativeId });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
  }
}

const range = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => `docs${String(from + i).padStart(4, '0')}`);

async function seedCompaniesAndPeople(projects) {
  step('Companies and executives');
  const eleanor = await as('eleanor');
  const cfoDeclined = ['docs0009', 'docs0019', 'docs0021', 'docs0034'];
  const cfoCompanies = await fileCompanies(eleanor, projects.cfo, {
    inUniverse: range(3, 36).filter((id) => id !== 'docs0015' && !cfoDeclined.includes(id)),
    declined: cfoDeclined,
    typed: [
      {
        companyName: 'Ashcombe & Rowe Holdings',
        industry: 'consumer goods',
        companyCountry: UAE,
        companyCity: 'Dubai',
        numEmployees: 2400,
        website: 'https://www.ashcombeandrowe.example',
        foundedYear: 1987,
        shortDescription: 'Family-owned distributor of food and household brands across the GCC.',
      },
    ],
  });
  const cfoPeople = await seedExecutives(projects.cfo, cfoCompanies, CFO_EXECUTIVES);
  console.log(
    `  CFO: ${Object.keys(cfoCompanies).length} companies, ${Object.keys(cfoPeople).length} executives`,
  );

  const james = await as('james');
  const cooCompanies = await fileCompanies(james, projects.coo, {
    inUniverse: range(41, 52),
    declined: [],
  });
  const cooPeople = await seedExecutives(projects.coo, cooCompanies, COO_EXECUTIVES);
  console.log(
    `  COO: ${Object.keys(cooCompanies).length} companies, ${Object.keys(cooPeople).length} executives`,
  );
  return { cfoCompanies, cfoPeople, cooCompanies, cooPeople };
}

async function main() {
  const me = await seedWorkspace();
  const staff = await seedStaff();
  const { clients, contacts } = await seedClients();
  const projects = await seedPositions(staff, clients, contacts);
  const filed = await seedCompaniesAndPeople(projects);
  const summary = { me, staff, clients, contacts, projects };
  writeFileSync(OUTPUT, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2).slice(0, 3000));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
