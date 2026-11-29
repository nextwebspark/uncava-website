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
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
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

function lastTokenIn(log, address, kind) {
  let mine = false;
  let token = null;
  for (const line of log.split('\n')) {
    if (line.includes('To:')) {
      mine = line.includes(address);
      continue;
    }
    const match = mine && line.match(new RegExp(`/auth/${kind}\\?token=([A-Za-z0-9_%.~-]+)`));
    if (match) token = match[1];
  }
  return token;
}

const LOG_OFFSET = existsSync(API_LOG) ? statSync(API_LOG).size : 0;

/**
 * The newest emailed link of a kind to an address, the way e2e/api/lib.sh `link_for` reads it. One printed since
 * this run began wins, so a token from an earlier database in the same log is never replayed; an invitation sent
 * by an earlier run is found in the whole log.
 */
async function emailedToken(address, kind) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const log = readFileSync(API_LOG);
    const token = lastTokenIn(log.subarray(LOG_OFFSET).toString('utf8'), address, kind);
    if (token) return token;
    await sleep(200);
  }
  const token = lastTokenIn(readFileSync(API_LOG, 'utf8'), address, kind);
  if (token) return token;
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

const step = (label) => console.warn(`\n== ${label}`);
const skipped = [];
const skip = (item, why) => {
  skipped.push({ item, why });
  console.warn(`  SKIP ${item}: ${why}`);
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
  console.warn(`  workspace ${me.workspaces[0].id}`);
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
      console.warn(`  ${person.name} joined`);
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
  console.warn(`  ${Object.keys(ids).length} staff, Tom Ashby invited`);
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
      console.warn(`  ${contact.name} accepted`);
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
  console.warn(
    `  ${Object.keys(clients).length} clients, ${Object.keys(contacts).length} contacts`,
  );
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
    const page = await session.get(`/projects/${projectId}/triage?status=${status}&size=100`);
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
    seniority: 'N-2',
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
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'female',
    nationality: 'Qatari',
    years: 17,
    status: 'callArranged',
    by: 'sofia',
    base: 1_300_000,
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
    title: 'Chief Financial Officer',
    seniority: 'C-Suite',
    gender: 'female',
    years: 18,
    status: 'identified',
    by: 'daniel',
    base: 1_150_000,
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

function executivePayload(exec, triageCompanyId, company, boardKey) {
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
      ([employer, title, period], index) => ({
        company: employer,
        title,
        period,
        location: index === 0 ? company.city : undefined,
      }),
    ),
    summary: exec.summary,
    customFields:
      boardKey && exec.board !== undefined ? { [boardKey]: exec.board ? 'yes' : 'no' } : undefined,
  };
  if (exec.base) {
    payload.compensation = {
      currency,
      baseSalary: exec.base,
      bonus: exec.bonus,
      noticePeriod: exec.seniority === 'C-Suite' ? '6 months' : '3 months',
      allowanceLines: [{ label: 'Housing', amount: Math.round((exec.base * 0.2) / 1000) * 1000 }],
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

async function seedExecutives(projectId, companyIds, executives, boardKey) {
  const admin = await as('eleanor');
  const { stages } = await admin.get('/workspace/pipeline');
  const statusIds = new Map(
    stages.flatMap((stage) => stage.statuses.map((status) => [status.key, status.id])),
  );
  const { reasons } = await admin.get('/workspace/pipeline/reasons');
  const reasonFor = (statusKey, label) =>
    reasons.find((r) => r.label === label && r.statusIds.includes(statusIds.get(statusKey)));

  const listed = await admin.get(`/projects/${projectId}/candidates?size=100`);
  const held = new Map(listed.candidates.map((c) => [c.fullName, c]));
  const created = {};
  for (const exec of executives) {
    let row = held.get(exec.name);
    if (!row) {
      const typed = exec.at.startsWith('typed:');
      const companyKey = typed ? exec.at.slice(6) : exec.at;
      const company = typed
        ? {
            name: companyKey,
            city: 'Dubai',
            country: UAE,
            domain: `${slug(companyKey).replaceAll('-', '')}.example`,
          }
        : universeRow(exec.at);
      const session = await as(exec.by);
      row = await session.post(
        `/projects/${projectId}/candidates`,
        executivePayload(exec, companyIds[companyKey], company, boardKey),
      );
    }
    if (row.status !== exec.status) {
      const reason = exec.exit ? reasonFor(exec.status, exec.exit) : undefined;
      if (exec.exit && !reason)
        skip(`exit reason "${exec.exit}" on ${exec.name}`, `not offered for ${exec.status}`);
      const session = await as(exec.by);
      row = await session.patch(`/projects/${projectId}/candidates/${row.id}`, {
        status: exec.status,
        reasonId: reason?.id,
        note: reason ? exec.exitNote : undefined,
      });
    }
    created[exec.name] = row;
  }
  return created;
}

async function findOrDefineColumn(session, projectId, definition) {
  const { columns } = await session.get(`/projects/${projectId}/custom-columns`);
  return (
    columns.find((c) => c.target === definition.target && c.label === definition.label) ??
    session.post(`/projects/${projectId}/custom-columns`, definition)
  );
}

// ---------------------------------------------------------------------------------------------- the record

const TAGS = [
  { label: 'Ex-Big Four', colour: 'accent' },
  { label: 'Open to relocate', colour: 'green' },
  { label: 'Board-ready', colour: 'violet' },
];

async function seedPersonRecord(projectId, people, staff) {
  step('Tags, owners and client visibility');
  const eleanor = await as('eleanor');
  const tagsHeld = await eleanor.get('/candidate-tags');
  const tagList = tagsHeld.tags ?? tagsHeld;
  const tagIds = {};
  for (const tag of TAGS) {
    const found =
      tagList.find((t) => t.label === tag.label) ?? (await eleanor.post('/candidate-tags', tag));
    tagIds[tag.label] = found.id;
  }
  for (const exec of CFO_EXECUTIVES) {
    const row = people[exec.name];
    for (const label of exec.tags ?? [])
      await eleanor.put(`/candidates/${row.personId}/tags/${tagIds[label]}`);
    if (exec.owner)
      await eleanor.put(`/candidates/${row.personId}/owner`, {
        ownerUserId: staff[exec.owner].userId,
      });
    if (exec.hidden && row.clientVisible !== false) {
      await eleanor.put(`/projects/${projectId}/candidates/${row.id}/client-visibility`, {
        clientVisible: false,
      });
    }
  }
  console.warn(`  ${TAGS.length} tags, owners on ${CFO_EXECUTIVES.filter((e) => e.owner).length}`);
  return tagIds;
}

const mention = (staffMember, ids) => `@[${staffMember.name}](user:${ids.userId})`;

/** Notes, logged calls and LinkedIn messages; written only for someone who has none yet. */
async function seedNotes(projectId, people, staff) {
  step('Notes and logged calls');
  const NOTES = [
    {
      on: 'Sarah Mitchell',
      by: 'eleanor',
      kind: 'meeting',
      title: 'First meeting at the Alderwick office',
      daysAgo: 9,
      pin: true,
      body: '**Strongest candidate so far.** Led the bond issue at Alderwick in 2024 and built the group reporting from scratch.\n\n- Wants a group role with board exposure\n- Open to a move within the GCC\n- Expects around AED 1.8m base',
    },
    {
      on: 'Sarah Mitchell',
      by: 'james',
      kind: 'general',
      daysAgo: 3,
      body: `Margaret asked for Sarah's view on the listing timeline before the panel. ${mention(STAFF.eleanor, staff.eleanor)} can you cover it on Thursday?`,
    },
    {
      on: 'Karim Aziz',
      by: 'sofia',
      kind: 'call',
      outcome: 'connected',
      title: 'Second call',
      daysAgo: 5,
      body: `Keen, but wants to understand the reporting line to the family board before the client interview. ${mention(STAFF.eleanor, staff.eleanor)} worth a word from you.`,
    },
    {
      on: 'Karim Aziz',
      by: 'eleanor',
      kind: 'meeting',
      title: 'Assessment interview',
      daysAgo: 2,
      body: 'Excellent on treasury and capital markets; has refinanced twice in a rising-rate market. Recommending him to Halden.',
    },
    {
      on: 'Daniel Weber',
      by: 'james',
      kind: 'meeting',
      title: 'Presented to Halden',
      daysAgo: 4,
      body: 'Walked Margaret Lindqvist through the candidate report. Feedback promised by the end of next week.',
    },
    {
      on: 'Nadia Haddad',
      by: 'sofia',
      kind: 'general',
      daysAgo: 6,
      body: 'Interview set for Tuesday at 10:00 with Eleanor and James. Nadia would need a 3-month notice buy-out.',
    },
    {
      on: 'Priya Raman',
      by: 'eleanor',
      kind: 'general',
      daysAgo: 1,
      body: `References requested from two former CEOs; the first came back very positive. ${mention(STAFF.james, staff.james)} please chase the second.`,
    },
    {
      on: 'Lina Saab',
      by: 'daniel',
      kind: 'call',
      outcome: 'connected',
      title: 'Screening call',
      daysAgo: 7,
      body: 'Good technical depth in FP&A; less exposure to treasury. Worth a screening interview.',
    },
    {
      on: 'Faisal Al Mansoori',
      by: 'sofia',
      kind: 'call',
      outcome: 'no_answer',
      daysAgo: 2,
      body: '',
    },
    {
      on: 'Faisal Al Mansoori',
      by: 'sofia',
      kind: 'linkedin',
      title: 'InMail sent',
      daysAgo: 4,
      body: 'Sent a short note about a confidential CFO role with a consumer group in Dubai.',
    },
    {
      on: 'Wei Chen',
      by: 'sofia',
      kind: 'call',
      outcome: 'connected',
      daysAgo: 1,
      body: 'Interested. Call with Eleanor booked for Wednesday at 16:00.',
    },
    {
      on: 'Fatima Al Kuwari',
      by: 'sofia',
      kind: 'linkedin',
      title: 'Replied on LinkedIn',
      daysAgo: 3,
      body: 'Happy to talk; prefers a call after 18:00 Doha time.',
    },
    {
      on: 'Saeed Al Ketbi',
      by: 'sofia',
      kind: 'call',
      outcome: 'connected',
      daysAgo: 6,
      body: 'Confirming interest after he speaks to his family about a move to Dubai.',
    },
    {
      on: "Joseph D'Souza",
      by: 'sofia',
      kind: 'call',
      outcome: 'voicemail',
      daysAgo: 1,
      body: 'Left a voicemail.',
    },
    {
      on: 'Vikram Menon',
      by: 'sofia',
      kind: 'linkedin',
      title: 'Connection request',
      daysAgo: 5,
      body: 'Connected; sent a message asking for 15 minutes next week.',
    },
    {
      on: 'Omar Khalil',
      by: 'sofia',
      kind: 'call',
      outcome: 'connected',
      daysAgo: 12,
      body: 'Not interested at this level: his package is already above the band.',
    },
    {
      on: 'Abdullah Al Qahtani',
      by: 'daniel',
      kind: 'general',
      daysAgo: 8,
      body: 'Ten years at Al Noor; known to the Halden chairman. Check for conflicts before any approach.',
    },
  ];
  let written = 0;
  const held = new Map();
  for (const note of NOTES) {
    const row = people[note.on];
    const session = await as(note.by);
    const path = `/projects/${projectId}/candidates/${row.id}/notes`;
    if (!held.has(note.on)) held.set(note.on, await session.get(path));
    const existing = held.get(note.on);
    const list = existing.notes ?? existing;
    if (list.some((n) => (n.body ?? '').startsWith(note.body.slice(0, 30)) && n.kind === note.kind))
      continue;
    const saved = await session.post(path, {
      kind: note.kind,
      body: note.body,
      format: 'markdown',
      title: note.title,
      outcome: note.outcome,
      occurredAt: note.kind === 'general' ? undefined : at(-note.daysAgo, 10),
    });
    if (note.pin) await session.patch(`${path}/${saved.id}/pin`, { pinned: true });
    note.id = saved.id;
    written++;
  }
  console.warn(`  ${written} notes written (${NOTES.length} in the set)`);
  return NOTES;
}

async function seedTasks(projectId, people, staff) {
  step('Tasks');
  const TASKS = [
    {
      on: 'Sarah Mitchell',
      by: 'james',
      to: 'eleanor',
      kind: 'email',
      title: 'Send Sarah the Halden brief',
      due: at(-2, 9),
    },
    {
      on: 'Karim Aziz',
      by: 'sofia',
      to: 'eleanor',
      kind: 'meeting',
      title: 'Prepare Karim for the client interview',
      due: at(0, 14),
    },
    {
      on: 'Priya Raman',
      by: 'eleanor',
      to: 'eleanor',
      kind: 'follow_up',
      title: 'Chase the second reference',
      due: at(3, 9),
    },
    {
      on: 'Daniel Weber',
      by: 'eleanor',
      to: 'james',
      kind: 'follow_up',
      title: "Get Margaret's feedback on Daniel",
      due: at(1, 11),
    },
    {
      on: 'Wei Chen',
      by: 'eleanor',
      to: 'sofia',
      kind: 'call',
      title: 'Call Wei Chen',
      due: at(0, 12),
    },
    {
      on: 'Faisal Al Mansoori',
      by: 'sofia',
      to: 'sofia',
      kind: 'call',
      title: 'Try Faisal again',
      due: at(-1, 8),
    },
    {
      on: 'Nadia Haddad',
      by: 'eleanor',
      to: 'sofia',
      kind: 'todo',
      title: "Write up Nadia's interview",
      due: at(-3, 15),
    },
    {
      on: 'Abdullah Al Qahtani',
      by: 'eleanor',
      to: 'daniel',
      kind: 'todo',
      title: 'Check Abdullah for conflicts',
      due: at(5, 9),
    },
    {
      on: 'Ali Hasan Juma',
      by: 'james',
      to: 'eleanor',
      kind: 'meeting',
      title: 'Book the interview with Ali',
      due: at(2, 10),
    },
    {
      on: 'Lina Saab',
      by: 'daniel',
      to: 'daniel',
      kind: 'email',
      title: 'Send Lina the screening questions',
      due: at(-5, 9),
      done: true,
    },
  ];
  let created = 0;
  for (const task of TASKS) {
    const row = people[task.on];
    const session = await as(task.by);
    const path = `/projects/${projectId}/candidates/${row.id}/tasks`;
    const { open, done } = await session.get(path);
    if ([...open, ...done].some((t) => t.title === task.title)) continue;
    const saved = await session.post(path, {
      title: task.title,
      kind: task.kind,
      assigneeUserId: staff[task.to].userId,
      dueAt: task.due,
    });
    if (task.done) await session.patch(`/tasks/${saved.id}`, { status: 'done' });
    created++;
  }
  console.warn(`  ${created} tasks created (${TASKS.length} in the set)`);
}

const SCORECARDS = [
  {
    on: 'Sarah Mitchell',
    reviewed: true,
    technical: [8, 9, 8, 7],
    behavioural: [9, 8, 8, 7],
    report: {
      careerSummary:
        'Twenty-two years in finance, the last six as CFO of Alderwick Dairy, where she built group reporting, led the 2024 bond issue and took the business through a five-country expansion.',
      coreValue:
        'Has already done most of what Halden needs for a listing: IFRS group reporting, an audit committee that trusts her, and a credible story with lenders.',
      concerns:
        'Has not yet run tax across more than five jurisdictions; would lean on the Head of Tax early.',
      workingStyle: 'Calm, structured and direct. Builds a strong second line and delegates well.',
      motivation: 'Wants a bigger platform and a seat at the board table; the listing is the draw.',
    },
  },
  {
    on: 'Karim Aziz',
    reviewed: true,
    technical: [9, 8, 9, 8],
    behavioural: [8, 9, 7, 8],
    report: {
      careerSummary:
        'CFO of Sahara Dairy Group since 2018, before that VP Finance at Crescent Food Industries; began his career in audit.',
      coreValue:
        'Deep treasury and capital-markets experience, two refinancings and a carve-out; trusted by family shareholders.',
      concerns:
        'His team at Sahara is smaller than Halden’s; would need to build a deputy quickly.',
      workingStyle: 'Analytical, persuasive with boards, hands-on in a crisis.',
      motivation: 'Wants a multi-country group and the step towards a listing.',
    },
  },
  { on: 'Priya Raman', reviewed: true, technical: [7, 9, 6, 6], behavioural: [7, 7, 8, 7] },
  { on: 'Daniel Weber', technical: [8, 7, 8, 9], behavioural: [8, 8, 6, 8] },
  { on: 'Nadia Haddad', technical: [7, 8, 6, 5], behavioural: [8, 6, 7, 7] },
  { on: 'Lina Saab', technical: [6, 7, 5, 5], behavioural: [7, 6, 6, 6] },
  { on: 'Ali Hasan Juma', technical: [7, 6, 7, 6], behavioural: [6, 7, 6, 6] },
];
const EVIDENCE = {
  high: 'Clear, specific examples at group level, with numbers and outcomes.',
  mid: 'Solid experience, though at divisional rather than group scale.',
  low: 'Limited direct exposure; would need support in the first year.',
};
const evidenceFor = (score) =>
  score >= 8 ? EVIDENCE.high : score >= 6 ? EVIDENCE.mid : EVIDENCE.low;

async function seedAssessments(projectId, people) {
  step('Assessments');
  const eleanor = await as('eleanor');
  const { assessment } = await eleanor.get(`/projects/${projectId}/position`);
  let saved = 0;
  for (const card of SCORECARDS) {
    const path = `/projects/${projectId}/candidates/${people[card.on].id}/assessment`;
    const current = await eleanor.get(path);
    if (current.scoredCount > 0) continue;
    const scores = [
      ...assessment.technical.map((c, i) => ({
        panel: 'technical',
        name: c.name,
        score: card.technical[i],
        evidence: evidenceFor(card.technical[i]),
      })),
      ...assessment.behavioural.map((c, i) => ({
        panel: 'behavioural',
        name: c.name,
        score: card.behavioural[i],
        evidence: evidenceFor(card.behavioural[i]),
      })),
    ];
    await eleanor.put(path, {
      version: current.version ?? null,
      scores,
      report: card.report ?? {},
      markReviewed: Boolean(card.reviewed),
    });
    saved++;
  }
  console.warn(`  ${saved} scorecards saved (${SCORECARDS.length} in the set)`);
}

/** A one-page PDF of plain text: enough for the documents panel to list, preview and download. */
function textPdf(lines) {
  const escape = (text) => text.replace(/[\\()]/g, (c) => `\\${c}`);
  const content = [
    'BT',
    '/F1 11 Tf',
    '14 TL',
    '56 780 Td',
    ...lines.map((line) => `(${escape(line)}) '`),
    'ET',
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

async function seedDocuments(projectId, people) {
  step('CVs');
  const eleanor = await as('eleanor');
  let uploaded = 0;
  for (const name of ['Sarah Mitchell', 'Karim Aziz']) {
    const exec = CFO_EXECUTIVES.find((e) => e.name === name);
    const path = `/projects/${projectId}/candidates/${people[name].id}/documents`;
    const existing = await eleanor.get(path);
    if ((existing.documents ?? existing).length) continue;
    const lines = [
      name,
      `${exec.title}, ${exec.career[0][0]}`,
      '',
      'Career',
      ...exec.career.map(([company, title, period]) => `${period}   ${title}, ${company}`),
      '',
      'Education',
      'MBA, finance',
      'Chartered accountant',
      '',
      'This CV is fictional sample data.',
    ];
    const form = new FormData();
    form.append(
      'file',
      new Blob([textPdf(lines)], { type: 'application/pdf' }),
      `${slug(name)}-cv.pdf`,
    );
    form.append('category', 'cv');
    await eleanor.upload(path, form);
    uploaded++;
  }
  console.warn(`  ${uploaded} CVs uploaded`);
}

async function seedCompanyNotes(projectId, companies) {
  step('Company notes');
  const NOTES = [
    {
      at: 'docs0003',
      by: 'eleanor',
      kind: 'general',
      body: 'Family-controlled; the CFO reports to the chairman as well as the CEO. Two strong finance leaders here.',
    },
    {
      at: 'docs0018',
      by: 'sofia',
      kind: 'call',
      body: 'Spoke to the HR director: the finance team is being restructured in Q1, so people may be open to a move.',
    },
    {
      at: 'docs0005',
      by: 'daniel',
      kind: 'general',
      body: 'Recent refinancing led by the CFO; treasury team of six in Riyadh.',
    },
  ];
  let written = 0;
  for (const note of NOTES) {
    const session = await as(note.by);
    const path = `/projects/${projectId}/triage/${companies[note.at]}/notes`;
    const existing = await session.get(path);
    if ((existing.notes ?? existing).some((n) => n.body === note.body)) continue;
    await session.post(path, { kind: note.kind, body: note.body, format: 'plain' });
    written++;
  }
  console.warn(`  ${written} company notes`);
}

async function seedSavedSearches(projectId) {
  step('Saved Strategy searches');
  const eleanor = await as('eleanor');
  const SEARCHES = [
    {
      name: 'Dairy and food producers, GCC',
      visibility: 'PRIVATE',
      filter: { industries: ['dairy', 'food production'], countries: [], employeeRange: null },
    },
    {
      name: 'UAE & KSA consumer goods, 3,000+ staff',
      visibility: 'SHARED',
      filter: {
        industries: ['consumer goods', 'food & beverages', 'food production', 'dairy'],
        countries: ['United Arab Emirates', 'Saudi Arabia'],
        employeeRange: { min: 3000, max: null },
      },
    },
  ];
  const { searches } = await eleanor.get(`/projects/${projectId}/strategy`);
  for (const search of SEARCHES) {
    const filter = {
      keywords: [],
      marketSegments: [],
      employeeBands: [],
      revenueBands: [],
      revenueRange: null,
      ...search.filter,
    };
    await eleanor.put(`/projects/${projectId}/strategy/filter`, { filter });
    if (!searches.some((s) => s.name === search.name)) {
      await eleanor.post(`/projects/${projectId}/strategy/searches`, {
        name: search.name,
        visibility: search.visibility,
      });
    }
  }
  // The firm's own clients are off-limits to every search it runs, as they would be in practice.
  await eleanor.put(`/projects/${projectId}/strategy/off-limits`, {
    apolloAccountIds: ['docs0001', 'docs0002', 'docs0015'],
  });
  console.warn(`  ${SEARCHES.length} searches, clients off-limits`);
}

async function seedDashboards(projectId) {
  step('Dashboards');
  const eleanor = await as('eleanor');
  const DASHBOARDS = [
    {
      base: '/dashboards',
      name: 'Partner overview',
      shared: true,
      widgets: [
        { queryId: 'openPositions', layout: { x: 0, y: 0, w: 3, h: 3 } },
        { queryId: 'executivesEngaged', layout: { x: 3, y: 0, w: 3, h: 3 } },
        { queryId: 'positionsOffTrack', layout: { x: 6, y: 0, w: 3, h: 3 } },
        { queryId: 'pipelineByStage', layout: { x: 0, y: 3, w: 6, h: 7 } },
        { queryId: 'executivesPerMember', layout: { x: 6, y: 3, w: 6, h: 7 } },
      ],
    },
    {
      base: `/projects/${projectId}/dashboards`,
      name: 'CFO search: weekly review',
      shared: true,
      widgets: [
        { queryId: 'companiesMapped', layout: { x: 0, y: 0, w: 3, h: 3 } },
        { queryId: 'executivesIdentified', layout: { x: 3, y: 0, w: 3, h: 3 } },
        { queryId: 'daysSinceLastExecutive', layout: { x: 6, y: 0, w: 3, h: 3 } },
        { queryId: 'executivesBy', layout: { x: 0, y: 3, w: 6, h: 7 } },
        { queryId: 'executivesPerResearcher', layout: { x: 6, y: 3, w: 6, h: 7 } },
      ],
    },
  ];
  const ids = {};
  for (const dashboard of DASHBOARDS) {
    const library = await eleanor.get(`${dashboard.base}/library`);
    const queries = new Map((library.queries ?? library).map((q) => [q.id, q]));
    const widgets = [];
    for (const widget of dashboard.widgets) {
      const query = queries.get(widget.queryId);
      if (!query) {
        skip(`chart ${widget.queryId}`, `not in the ${dashboard.base} library`);
        continue;
      }
      widgets.push({
        queryId: widget.queryId,
        chart: query.defaultChart,
        options: {},
        layout: widget.layout,
      });
    }
    const listed = await eleanor.get(dashboard.base);
    const existing = (listed.dashboards ?? listed).find((d) => d.name === dashboard.name);
    const body = {
      name: dashboard.name,
      shared: dashboard.shared,
      widgets,
      version: existing?.version ?? null,
    };
    const saved = existing
      ? await eleanor.put(`${dashboard.base}/${existing.id}`, body)
      : await eleanor.post(dashboard.base, body);
    ids[dashboard.name] = saved.id;
  }
  console.warn(`  ${Object.keys(ids).length} dashboards`);
  return ids;
}

async function seedEmailSettings() {
  step('Email templates and signature');
  const TEMPLATES = [
    {
      by: 'eleanor',
      name: 'First approach: confidential role',
      shared: true,
      subject: 'A confidential {{positionTitle}} role',
      body: 'Dear {{firstName}},\n\nI lead a confidential {{positionTitle}} search for a consumer group in the region, and your work as {{currentTitle}} at {{currentCompany}} stood out.\n\nWould you have 20 minutes this week for a short, discreet conversation?\n\nBest regards,\n{{senderFirstName}}',
    },
    {
      by: 'eleanor',
      name: 'Interview confirmation',
      shared: true,
      subject: 'Your interview for the {{positionTitle}} role',
      body: 'Dear {{firstName}},\n\nThank you for making the time. I am glad to confirm your interview; the details are below.\n\nPlease let me know if anything changes.\n\nKind regards,\n{{senderFirstName}}',
    },
    {
      by: 'sofia',
      name: 'Follow-up after no reply',
      shared: false,
      subject: 'Following up',
      body: 'Dear {{firstName}},\n\nI wanted to follow up on my note last week about a {{positionTitle}} opportunity. Is a short call possible in the next few days?\n\nBest,\n{{senderFirstName}}',
    },
  ];
  let created = 0;
  for (const template of TEMPLATES) {
    const session = await as(template.by);
    const listed = await session.get('/me/email-templates');
    if ((listed.templates ?? listed).some((t) => t.name === template.name)) continue;
    await session.post('/me/email-templates', {
      name: template.name,
      subject: template.subject,
      body: template.body,
      shared: template.shared,
    });
    created++;
  }
  const eleanor = await as('eleanor');
  const signatures = await eleanor.get('/me/signatures');
  if (!(signatures.signatures ?? signatures).some((s) => s.name === 'Meridian standard')) {
    await eleanor.post('/me/signatures', {
      name: 'Meridian standard',
      layout: 'CLASSIC',
      fields: {
        company: 'Meridian Search Partners',
        website: 'https://www.meridiansearch.example',
        address: 'Level 14, Emirates Towers Boulevard, Dubai',
        mobile: '+971 50 555 0142',
      },
      showPhoto: false,
      showLogo: false,
      showBookingLink: false,
      disclaimer: 'This email and any attachments are confidential.',
      isDefault: true,
    });
  }
  console.warn(`  ${created} templates, Eleanor's signature`);
}

/**
 * Everything above happened in the last minute, which would make every weekly chart one spike. Spreads the
 * history over the positions' real timelines, deterministically, so a re-run lands on the same dates.
 */
function backdateHistory(projects, notes) {
  step('Spreading the history over the timeline');
  const stageDepth = {
    identified: 0,
    contacted: 1,
    callArranged: 1,
    engaged: 1,
    notInterested: 1,
    unresponsive: 1,
    interested: 2,
    interviewBeingArranged: 2,
    interviewArranged: 2,
    recommended: 2,
    withdrew: 2,
    presentedAwaitingFeedback: 3,
    shortlisted: 3,
    references: 4,
  };
  const statements = [
    `UPDATE app_lm_project SET created_at = now() - interval '55 days' WHERE id = ${quote(projects.cfo)}`,
    `UPDATE app_lm_project SET created_at = now() - interval '27 days' WHERE id = ${quote(projects.coo)}`,
    `UPDATE app_lm_project SET created_at = now() - interval '6 days' WHERE id = ${quote(projects.hr)}`,
    `UPDATE app_lm_project SET created_at = now() - interval '270 days', archived_at = now() - interval '150 days' WHERE id = ${quote(projects.archived)}`,
    `UPDATE app_lm_project_triage_company SET created_at = now() - make_interval(days => 50 - (abs(hashtext(id::text)) % 12))
       WHERE project_id = ${quote(projects.cfo)}`,
    `UPDATE app_lm_project_triage_company SET created_at = now() - make_interval(days => 24 - (abs(hashtext(id::text)) % 6))
       WHERE project_id = ${quote(projects.coo)}`,
  ];
  const plan = [
    ...CFO_EXECUTIVES.map((e) => [projects.cfo, e, 48, 26]),
    ...COO_EXECUTIVES.map((e) => [projects.coo, e, 22, 18]),
  ];
  plan.forEach(([projectId, exec, span, researchWindow], index) => {
    const depth = stageDepth[exec.status] ?? 0;
    // Further-on candidates were found earlier; the long tail of research is recent.
    // Those further on were found early in the search and moved recently; research keeps arriving every week.
    const addedDaysAgo =
      depth === 0
        ? 2 + ((index * 5) % researchWindow)
        : Math.min(span, Math.round(span * (0.4 + depth * 0.12)) + (index % 5) * 2);
    const movedDaysAgo =
      depth === 0 ? addedDaysAgo : depth === 1 ? 3 + (index % 12) : 1 + (index % 9);
    const match = `project_id = ${quote(projectId)} AND person_id = (SELECT person_id FROM app_lm_project_candidate c
                   JOIN app_lm_person p ON p.id = c.person_id WHERE c.project_id = ${quote(projectId)} AND p.full_name = ${quote(exec.name)})`;
    statements.push(
      `UPDATE app_lm_project_candidate SET created_at = now() - interval '${addedDaysAgo} days',
         status_changed_at = now() - interval '${movedDaysAgo} days' WHERE ${match}`,
      `UPDATE app_lm_person_activity SET occurred_at = now() - interval '${addedDaysAgo} days'
         WHERE ${match} AND kind IN ('ADDED_TO_POOL', 'MAPPED')`,
      `UPDATE app_lm_person_activity SET occurred_at = now() - interval '${movedDaysAgo} days'
         WHERE ${match} AND kind = 'STATUS_CHANGED'`,
    );
  });
  // ADDED_TO_POOL rows carry no project; date them with the person's first mapping.
  statements.push(`UPDATE app_lm_person_activity a SET occurred_at = c.created_at
     FROM app_lm_project_candidate c WHERE a.kind = 'ADDED_TO_POOL' AND a.person_id = c.person_id`);
  for (const note of notes.filter((n) => n.body)) {
    statements.push(`UPDATE app_lm_person_note SET created_at = date_trunc('day', now()) - interval '${note.daysAgo} days'
       + interval '10 hours' WHERE project_id = ${quote(projects.cfo)} AND body = ${quote(note.body.trim())}`);
  }
  statements.push(
    `UPDATE app_lm_person_note SET created_at = occurred_at WHERE occurred_at IS NOT NULL AND created_at > occurred_at`,
  );
  statements.push(`UPDATE app_lm_person_activity a SET occurred_at = n.created_at FROM app_lm_person_note n
     WHERE a.kind = 'NOTE_ADDED' AND a.details->>'noteId' = n.id::text`);
  statements.push(`UPDATE app_lm_person_activity a SET occurred_at = LEAST(c.created_at + interval '1 day', now())
     FROM app_lm_project_candidate c
     WHERE a.person_id = c.person_id AND a.kind IN ('TAGGED', 'OWNER_CHANGED', 'CLIENT_VISIBILITY_CHANGED')`);
  sql(statements.join(';\n'));
  console.warn(`  ${plan.length} executives spread over their positions' timelines`);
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
  console.warn(`  CFO ${cfo.id}\n  COO ${coo.id}\n  HRD ${hr.id}\n  archived ${supply.id}`);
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
  const boardColumn = await findOrDefineColumn(eleanor, projects.cfo, {
    target: 'candidate',
    label: 'Board experience',
    dataType: 'boolean',
  });
  const cfoPeople = await seedExecutives(
    projects.cfo,
    cfoCompanies,
    CFO_EXECUTIVES,
    boardColumn.fieldKey,
  );
  console.warn(
    `  CFO: ${Object.keys(cfoCompanies).length} companies, ${Object.keys(cfoPeople).length} executives`,
  );

  const james = await as('james');
  const cooCompanies = await fileCompanies(james, projects.coo, {
    inUniverse: range(41, 52),
    declined: [],
  });
  const cooPeople = await seedExecutives(projects.coo, cooCompanies, COO_EXECUTIVES);
  console.warn(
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
  await seedPersonRecord(projects.cfo, filed.cfoPeople, staff);
  const notes = await seedNotes(projects.cfo, filed.cfoPeople, staff);
  await seedTasks(projects.cfo, filed.cfoPeople, staff);
  await seedAssessments(projects.cfo, filed.cfoPeople);
  await seedDocuments(projects.cfo, filed.cfoPeople);
  await seedCompanyNotes(projects.cfo, filed.cfoCompanies);
  await seedSavedSearches(projects.cfo);
  const dashboards = await seedDashboards(projects.cfo);
  await seedEmailSettings();
  backdateHistory(projects, notes);
  const web = process.env.WEB ?? 'http://localhost:5173';
  const workspace = me.workspaces[0];
  const pick = (people, names) =>
    Object.fromEntries(
      names.map((name) => [
        name,
        { candidateId: people[name].id, personId: people[name].personId },
      ]),
    );
  const summary = {
    workspace: { id: workspace.id, name: workspace.name, mode: workspace.mode },
    password: PASSWORD,
    logins: [
      ...Object.entries(STAFF).map(([key, person]) => ({
        name: person.name,
        email: addressOf(key),
        password: PASSWORD,
        role: person.role,
        title: person.title,
        userId: staff[key].userId,
        memberId: staff[key].memberId,
      })),
      {
        name: CONTACTS.margaret.name,
        email: contactEmail(CONTACTS.margaret),
        password: PASSWORD,
        role: 'CLIENT (pure)',
        title: CONTACTS.margaret.position,
        seatedOn: 'Chief Financial Officer',
      },
    ],
    outstandingInvitations: [
      { email: emailOf(OUTSTANDING_INVITE.local), as: 'staff MEMBER' },
      ...['robert', 'amira'].map((key) => ({
        email: contactEmail(CONTACTS[key]),
        as: `client contact, ${CONTACTS[key].position}`,
      })),
    ],
    clients,
    clientContacts: contacts,
    projects: {
      cfo: {
        id: projects.cfo,
        title: 'Chief Financial Officer',
        client: 'Halden Consumer Group',
        type: 'SEARCH',
        lead: 'Eleanor Whitfield, James Okafor',
      },
      coo: {
        id: projects.coo,
        title: 'Chief Operating Officer',
        client: 'Gulf Table Group',
        type: 'MAPPING',
        lead: 'James Okafor',
      },
      hr: {
        id: projects.hr,
        title: 'Group HR Director',
        client: 'Al Bayan Group',
        type: 'SEARCH',
        lead: 'Sofia Marchetti',
      },
      archived: {
        id: projects.archived,
        title: 'Head of Supply Chain',
        client: 'Gulf Table Group',
        archived: true,
      },
    },
    candidates: pick(filed.cfoPeople, [
      'Sarah Mitchell',
      'Karim Aziz',
      'Daniel Weber',
      'Nadia Haddad',
      'Priya Raman',
      'Wei Chen',
      'Omar Khalil',
    ]),
    companies: {
      alderwickDairy: filed.cfoCompanies.docs0003,
      khorFoodIndustries: filed.cfoCompanies.docs0018,
    },
    dashboards,
    routes: {
      home: `${web}/`,
      positions: `${web}/positions`,
      cfoBrief: `${web}/projects/${projects.cfo}`,
      cfoStrategy: `${web}/projects/${projects.cfo}/strategy`,
      cfoCompanies: `${web}/projects/${projects.cfo}/companies/universe`,
      cfoPipeline: `${web}/projects/${projects.cfo}/pipeline`,
      cfoReports: `${web}/projects/${projects.cfo}/reports`,
      cfoTeam: `${web}/projects/${projects.cfo}/team`,
      cooCompanies: `${web}/projects/${projects.coo}/companies/universe`,
      candidates: `${web}/candidates`,
      dashboards: `${web}/dashboards`,
      tasks: `${web}/tasks`,
      clients: `${web}/clients`,
      team: `${web}/team`,
      emailTemplates: `${web}/settings/email-templates`,
      signature: `${web}/settings/signature`,
      tags: `${web}/settings/candidate-tags`,
    },
    skipped,
  };
  writeFileSync(OUTPUT, `${JSON.stringify(summary, null, 2)}\n`);
  console.warn(`\n${JSON.stringify(summary, null, 2)}\nWritten to ${OUTPUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
