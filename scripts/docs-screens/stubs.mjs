/**
 * Route stubs for the docs screens the local stack cannot produce: a connected mailbox and calendar, the
 * AI's answers, and the Notetaker. Each export is a factory answering an array for `signedInContext({ stubs })`
 * (see lib.mjs `installStubs`); every argument is optional, and an id left out matches any. Shapes follow the
 * SPA's own types in app-lightmove `apps/web/src/features/<feature>/api/*.ts`.
 *
 * Several stubs read the real record first (the brief, the executive, the triage rows) with the browser's own
 * token, so their words follow whichever position and executive the screen opens.
 *
 * Everything here is invented: people, figures and quotes. Companies come from universe.sql.
 */

const API = '/api/v1';
const ZONE_OFFSET = '+04:00';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// ---------------------------------------------------------------------------------------------- plumbing

/** A route under /api/v1; `:name` segments take the id given for them, or any id. */
function api(path, ids = {}, { query = true } = {}) {
  const pattern = path
    .split('/')
    .map((segment) =>
      segment.startsWith(':')
        ? ids[segment.slice(1)]
          ? escape(ids[segment.slice(1)])
          : '[^/?#]+'
        : escape(segment),
    )
    .join('/');
  return new RegExp(`${escape(API)}${pattern}${query ? '(?:\\?.*)?' : ''}$`);
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const segmentAfter = (request, name) => {
  const parts = new URL(request.url()).pathname.split('/');
  return parts[parts.indexOf(name) + 1];
};

const params = (request) => new URL(request.url()).searchParams;

const json = (request) => {
  try {
    return request.postDataJSON() ?? {};
  } catch {
    return {};
  }
};

/** An event stream as `streamEvents` parses it, in one body. */
const sse = (events) =>
  events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join('');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const cache = new Map();

/** A GET with the page's own token, through the dev server's proxy; null when it fails. */
async function readAs(request, path) {
  const authorization = request.headers().authorization;
  const key = `${authorization}|${path}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(new URL(`${API}${path}`, request.url()), {
        headers: authorization ? { authorization } : {},
      })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    );
  }
  return cache.get(key);
}

async function candidateOf(request, projectId, candidateId) {
  return readAs(request, `/projects/${projectId}/candidates/${candidateId}`);
}

const meOf = (request) => readAs(request, '/auth/me');
const briefOf = (request, projectId) => readAs(request, `/projects/${projectId}/position`);

/** The executive a stub speaks for, read off the record when it can be, else Sarah Mitchell. */
async function executiveOf(request, projectId, candidateId) {
  const row = projectId && candidateId ? await candidateOf(request, projectId, candidateId) : null;
  const fullName = row?.fullName ?? 'Sarah Mitchell';
  return {
    fullName,
    firstName: fullName.split(/\s+/)[0],
    company: row?.companyName ?? row?.career?.[0]?.company ?? 'Alderwick Dairy',
    title: row?.title ?? 'Chief Financial Officer',
    career: row?.career ?? [],
    currency: row?.compensation?.currency ?? 'AED',
    city: row?.locationCity ?? 'Abu Dhabi',
    country: row?.locationCountry ?? 'United Arab Emirates',
    personId: row?.personId ?? null,
  };
}

async function consultantOf(request) {
  const me = await meOf(request);
  return {
    userId: me?.id ?? 'docs-consultant',
    fullName: me?.fullName ?? 'Eleanor Whitfield',
    avatarUrl: me?.avatarUrl ?? null,
  };
}

/** The brief's competencies, or the seeded CFO brief's when it cannot be read. */
async function competenciesOf(request, projectId) {
  const brief = projectId ? await briefOf(request, projectId) : null;
  const technical = brief?.assessment?.technical ?? [];
  const behavioural = brief?.assessment?.behavioural ?? [];
  if (technical.length + behavioural.length > 0) {
    return [
      ...technical.map((row) => ({ panel: 'TECHNICAL', name: row.name, weight: row.weight })),
      ...behavioural.map((row) => ({ panel: 'BEHAVIOURAL', name: row.name, weight: row.weight })),
    ];
  }
  return [
    ['TECHNICAL', 'Financial strategy & planning', 30],
    ['TECHNICAL', 'IFRS reporting & controls', 25],
    ['TECHNICAL', 'Treasury & capital markets', 25],
    ['TECHNICAL', 'M&A and integration', 20],
    ['BEHAVIOURAL', 'Strategic leadership', 30],
    ['BEHAVIOURAL', 'Board presence', 30],
    ['BEHAVIOURAL', 'Team building', 20],
    ['BEHAVIOURAL', 'Change leadership', 20],
  ].map(([panel, name, weight]) => ({ panel, name, weight }));
}

// ---------------------------------------------------------------------------------------------- clock

/** The consultants' zone is Asia/Dubai (UTC+4, no daylight saving), so local times are plain offsets. */
const localDate = (instant = Date.now()) =>
  new Date(instant + 4 * 60 * MINUTE).toISOString().slice(0, 10);
const at = (date, time) => new Date(`${date}T${time}:00${ZONE_OFFSET}`).toISOString();
const shift = (date, days) => localDate(Date.parse(`${date}T12:00:00${ZONE_OFFSET}`) + days * DAY);
const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();
const iso = (instant) => new Date(instant).toISOString();
/** "mm:ss" into a call, as call suggestions and coverage quote it. */
const callTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// ---------------------------------------------------------------------------------------------- mailbox

/**
 * The consultant's mailbox (and with it their calendar) connected and healthy: Outreach's mailbox chip and a
 * composer that can send or schedule, no "Connect mailbox" nudge on Home, Book a meeting offered on an executive.
 */
export function mailboxConnected({ address, provider = 'google' } = {}) {
  return [
    {
      match: api('/outreach/mailbox'),
      method: 'GET',
      body: async (request) => {
        const me = await meOf(request);
        return {
          offered: true,
          providers: ['google', 'microsoft'],
          bookingLinkOffered: true,
          connection: {
            address: address ?? me?.email ?? 'eleanor.whitfield@meridiansearch.example',
            bookingLink: null,
            provider,
            status: 'ACTIVE',
            dailyCap: 150,
            timeZone: 'Asia/Dubai',
            connectedAt: iso(Date.now() - 21 * DAY),
            movesOffNylas: false,
            runsStoppedByMove: 0,
            liveSequences: 1,
            livePeople: 4,
            readsReplies: true,
            reconnectToReadReplies: false,
            sentToday: 6,
            scheduledEmails: 3,
          },
        };
      },
    },
  ];
}

/** Mailboxes offered to the workspace but this consultant's not yet connected: the Connect card and nudges. */
export function mailboxNotConnected() {
  return [
    {
      match: api('/outreach/mailbox'),
      method: 'GET',
      body: {
        offered: true,
        providers: ['google', 'microsoft'],
        bookingLinkOffered: true,
        connection: null,
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- home

/**
 * Home's Today card: three meetings on the consultant's calendar today, at 09:30, 11:30 and 15:00 Dubai time
 * (whichever are over when the screen is taken draw as past; "Before your next call" points at the next one). `people` names who they are with; give real
 * `personId`/`candidateId`s so "View executive" opens them.
 */
export function homeToday({
  projectId = null,
  positionTitle = 'Chief Financial Officer',
  clientName = 'Halden Consumer Group',
  people = [{ name: 'Karim Aziz' }, { name: 'Sarah Mitchell' }, { name: 'Wei Chen' }],
} = {}) {
  const plan = [
    { time: '09:30', minutes: 30, title: 'Follow-up call', video: 'Google Meet' },
    { time: '11:30', minutes: 45, title: 'Second conversation', video: 'Google Meet' },
    { time: '15:00', minutes: 30, title: 'Introductory call', video: 'Zoom' },
  ];
  return [
    ...mailboxConnected(),
    {
      match: api('/me/meetings/today'),
      method: 'GET',
      body: () => {
        const today = localDate();
        return {
          meetings: plan.map((slot, index) => {
            const person = people[index % people.length];
            const startsAt = Date.parse(at(today, slot.time));
            const endsAt = startsAt + slot.minutes * MINUTE;
            return {
              id: `docs-today-${index + 1}`,
              title: slot.title,
              startsAt: iso(startsAt),
              endsAt: iso(endsAt),
              joinUrl: endsAt > Date.now() ? `https://meet.example/docs-${index + 1}` : null,
              videoProvider: slot.video,
              personId: person.personId ?? `docs-person-${index + 1}`,
              personName: person.name,
              projectId: person.projectId ?? projectId,
              candidateId: person.candidateId ?? null,
              positionTitle: projectId || person.projectId ? positionTitle : null,
              clientName: projectId || person.projectId ? clientName : null,
            };
          }),
        };
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- book a meeting

/** Busy stretches per weekday (0 = Sunday), in Dubai local time; the week reads like a real diary. */
const BUSY = {
  1: [
    ['09:30', '10:30'],
    ['13:00', '14:00'],
    ['16:00', '16:30'],
  ],
  2: [
    ['11:00', '12:30'],
    ['15:00', '15:30'],
  ],
  3: [
    ['09:00', '09:30'],
    ['14:00', '16:00'],
  ],
  4: [
    ['10:00', '11:00'],
    ['12:30', '13:30'],
    ['16:30', '17:30'],
  ],
  5: [['12:00', '13:00']],
};

/** Book a meeting's week: the consultant's free/busy over seven days and their working hours, Mon–Fri 09:00–18:00. */
export function bookMeeting({ projectId, candidateId, address } = {}) {
  return [
    ...mailboxConnected({ address }),
    {
      match: api('/projects/:projectId/outreach/candidates/:candidateId/meetings/calendar', {
        projectId,
        candidateId,
      }),
      method: 'GET',
      body: async (request) => {
        const me = await meOf(request);
        const today = localDate();
        const asked = params(request).get('from');
        const from = asked && asked > today ? asked : today;
        const days = Number(params(request).get('days') ?? 7);
        const dates = Array.from({ length: days }, (_, index) => shift(from, index));
        const busy = dates.flatMap((date) =>
          (BUSY[weekday(date)] ?? []).map(([start, end]) => ({
            start: at(date, start),
            end: at(date, end),
          })),
        );
        const workingHours = dates
          .filter((date) => weekday(date) >= 1 && weekday(date) <= 5)
          .map((date) => ({ start: at(date, '09:00'), end: at(date, '18:00') }));
        return {
          address: address ?? me?.email ?? 'eleanor.whitfield@meridiansearch.example',
          timeZone: 'Asia/Dubai',
          provider: 'google',
          from,
          days,
          earliestDate: today,
          latestDate: shift(today, 60),
          busy,
          workingHours,
          workingHoursSource: 'PERSONAL',
          minMinutes: 5,
          maxMinutes: 480,
          zoomOffered: false,
        };
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- find executives

const CRITERIA = {
  levels: ['C_LEVEL', 'SENIOR_VP'],
  functionTerms: ['Finance', 'Financial'],
  standaloneTitles: ['CFO'],
  localLevelWords: ['Group'],
  excludedWords: ['Assistant', 'Intern'],
  suggestions: ['Controller', 'Treasury'],
  roleSummary: 'Group CFO for a GCC consumer business preparing to list',
  countryCodes: ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'],
  perCompany: 5,
};

/** Who each searched company turns up, by its place in the search. */
const FOUND_AT = [
  [
    [
      'Hana Al Suwaidi',
      'Chief Financial Officer',
      'Al Ain, United Arab Emirates',
      'AE',
      'FITS',
      'STRONG',
      92,
      ['ROLE_WORD:Financial', 'LEVEL:TOP', 'TITLE_CONFIRMED', 'LIVES_IN_ROLE_COUNTRY:AE'],
    ],
    [
      'Rohan Mehta',
      'VP Finance',
      'Dubai, United Arab Emirates',
      'AE',
      'FITS',
      'GOOD',
      78,
      ['ROLE_WORD:Finance', 'LEVEL:SENIOR_VICE_PRESIDENT', 'LIVES_IN_ROLE_COUNTRY:AE'],
    ],
    [
      'Layla Mansour',
      'Group Financial Controller',
      'Abu Dhabi, United Arab Emirates',
      'AE',
      'FITS',
      'POSSIBLE',
      61,
      ['ROLE_WORD:Financial', 'LEVEL:HEAD', 'LIVES_IN_ROLE_COUNTRY:AE'],
    ],
    ['Mariam Khoury', null, 'Dubai, United Arab Emirates', 'AE', 'NO_TITLE', null, null, []],
    [
      'Ahmed Saeed',
      'Finance Manager',
      'Al Ain, United Arab Emirates',
      'AE',
      'NOT_FIT',
      null,
      null,
      ['BELOW_LEVEL'],
    ],
  ],
  [
    [
      'Faris Al Otaibi',
      'Chief Financial Officer',
      'Riyadh, Saudi Arabia',
      'SA',
      'FITS',
      'STRONG',
      88,
      ['ROLE_WORD:Financial', 'LEVEL:TOP', 'FOUND_BY_BOTH', 'LIVES_IN_REGION:SA'],
    ],
    [
      'Sameer Qureshi',
      'SVP Finance & Strategy',
      'Riyadh, Saudi Arabia',
      'SA',
      'FITS',
      'GOOD',
      74,
      ['ROLE_WORD:Finance', 'LEVEL:SENIOR_VICE_PRESIDENT', 'NEW_IN_ROLE:7'],
    ],
    [
      'Noura Al Shammari',
      'Head of Procurement',
      'Riyadh, Saudi Arabia',
      'SA',
      'NOT_FIT',
      null,
      null,
      ['NO_FUNCTION_WORD'],
    ],
    ['Bilal Rahman', null, 'Jeddah, Saudi Arabia', 'SA', 'NO_TITLE', null, null, []],
  ],
  [
    [
      'Khalid Al Zahrani',
      'Group Chief Financial Officer',
      'Jeddah, Saudi Arabia',
      'SA',
      'FITS',
      'STRONG',
      86,
      ['ROLE_WORD:Financial', 'LEVEL:TOP', 'TITLE_CONFIRMED', 'LIVES_IN_REGION:SA'],
    ],
    [
      'Dina Farouk',
      'Finance Director',
      'Jeddah, Saudi Arabia',
      'SA',
      'FITS',
      'POSSIBLE',
      57,
      ['ROLE_WORD:Finance', 'LEVEL:HEAD', 'LIVES_IN_REGION:SA'],
    ],
    [
      'Joseph Mathew',
      'Financial Planning Manager',
      'Jeddah, Saudi Arabia',
      'SA',
      'NOT_FIT',
      null,
      null,
      ['BELOW_LEVEL'],
    ],
    [
      'Omar Haddad',
      'Assistant Finance Director',
      'Dammam, Saudi Arabia',
      'SA',
      'NOT_FIT',
      null,
      null,
      ['LEAVE_OUT:Assistant'],
    ],
  ],
];

const slugOf = (name) => `${name.toLowerCase().replace(/[^a-z]+/g, '-')}-example`;

function suggestedPeopleAt(company, index) {
  const found = FOUND_AT[index % FOUND_AT.length];
  return found.map(
    ([fullName, title, location, countryCode, verdict, band, score, reasons], rank) => ({
      linkedinSlug: slugOf(fullName),
      verdict,
      score,
      band,
      rank: rank + 1,
      reasons,
      foundBy: reasons.includes('FOUND_BY_BOTH') ? 'BOTH' : 'LIVE',
      candidateId: null,
      person: {
        linkedinSlug: slugOf(fullName),
        fullName,
        title,
        companyName: company.companyName,
        companyLinkedinUrl: null,
        companyLogoUrl: null,
        location,
        countryCode,
        photoUrl: null,
        profileUrl: null,
        about: title ? `${title} at ${company.companyName}.` : null,
        career: title
          ? [
              { company: company.companyName, title, period: '2021 – present', location },
              {
                company: 'Coastline FMCG',
                title: 'Head of Finance',
                period: '2015 – 2021',
                location: 'Dubai, United Arab Emirates',
              },
            ]
          : [{ company: company.companyName, title: null, period: '2022 – present', location }],
        education: [
          {
            school: 'American University of Sharjah',
            degree: 'BSc Accounting',
            period: '2003 – 2007',
          },
        ],
        skills: ['IFRS', 'Treasury', 'FP&A'],
        languages: ['English', 'Arabic'],
        details: null,
        candidateId: null,
        held: true,
      },
    }),
  );
}

function resultOf(company, people) {
  const fits = people.filter((one) => one.verdict === 'FITS').length;
  const noTitle = people.filter((one) => one.verdict === 'NO_TITLE').length;
  const notFit = people.filter((one) => one.verdict === 'NOT_FIT').length;
  return {
    triageCompanyId: company.triageCompanyId,
    companyName: company.companyName,
    outcome: fits > 0 ? 'FOUND' : 'NOTHING_FIT',
    found: people.length,
    fits,
    noTitle,
    notFit,
    bought: fits + 1,
    cached: people.length - fits - 1,
    matched: people.length + 6,
    indexFound: people.length - 1,
    titleChecks: people.length + 4,
  };
}

/**
 * Find executives on a Companies stage: the AI's search drafted from the brief, the free counts line, and a
 * finished search of three In universe companies (the first three whose names are in `companyNames`, else the
 * stage's first three), each with people rated Strong/Good/Possible, "Title not on record" and "Doesn't fit the
 * role". `live: true` starts with no search, so a search (tick companies → Find executives) shows it running
 * before it lands on the same results: `secondsPerCompany` apart, read when the panel next polls, every 15 s
 * while the position's live stream is up (3 s without it), so allow ~15 s; `draft: true` starts with nothing saved, so the panel shows the AI drafting the search.
 */
export function findExecutives({
  projectId,
  companyNames = ['Rimal Dairy Co.', 'Darb Food Holding', 'Ardh Consumer Holding'],
  live = false,
  draft = false,
  secondsPerCompany = 3,
} = {}) {
  const runId = 'docs-sourcing-run';
  const state = {
    saved: draft ? null : { criteria: CRITERIA, source: 'AI', briefChanged: false },
    startedAt: null,
    companies: null,
  };
  const finishedAt = Date.now() - 6 * MINUTE;

  const triageOf = async (request) => {
    const page = await readAs(
      request,
      `/projects/${segmentAfter(request, 'projects')}/triage?status=inUniverse&size=100`,
    );
    return (page?.companies ?? []).map((row) => ({
      triageCompanyId: row.id,
      companyName: row.companyName,
    }));
  };
  const defaultCompanies = async (request) => {
    const rows = await triageOf(request);
    const named = companyNames
      .map((name) => rows.find((row) => row.companyName === name))
      .filter(Boolean);
    const chosen =
      named.length >= 3
        ? named
        : [...named, ...rows.filter((row) => !named.includes(row))].slice(0, 3);
    return chosen.length > 0
      ? chosen
      : companyNames.map((companyName, index) => ({
          triageCompanyId: `docs-triage-${index + 1}`,
          companyName,
        }));
  };
  const companiesOf = async (request, ids) => {
    const rows = await triageOf(request);
    return ids.map(
      (id, index) =>
        rows.find((row) => row.triageCompanyId === id) ?? {
          triageCompanyId: id,
          companyName: companyNames[index] ?? 'Company',
        },
    );
  };

  /** How far the search has got: every company done when it is not live, else one more every few seconds. */
  const runOf = () => {
    if (!state.companies) return null;
    const elapsed = state.startedAt === null ? Infinity : (Date.now() - state.startedAt) / 1000;
    const total = state.companies.length;
    const done = Math.min(total, Math.floor(elapsed / secondsPerCompany));
    const startedAt = state.startedAt ?? finishedAt - total * secondsPerCompany * 1000;
    const finished = state.companies.slice(0, done);
    const people = finished.map((company) =>
      suggestedPeopleAt(company, state.companies.indexOf(company)),
    );
    const fits = people.flat().filter((one) => one.verdict === 'FITS').length;
    const complete = done === total;
    return {
      id: runId,
      status: complete ? 'COMPLETED' : 'RUNNING',
      companies: state.companies.map((company) => ({ ...company, searchable: true })),
      companiesTotal: total,
      companiesDone: done,
      suggested: fits,
      profilesBought: finished.length * 3,
      profilesCached: finished.length,
      stopRequested: false,
      searched: state.saved?.criteria ?? CRITERIA,
      outcomes: finished.map((company, index) => resultOf(company, people[index])),
      progress: state.companies.slice(0, Math.min(total, done + 1)).map((company, index) => {
        const began = startedAt + index * secondsPerCompany * 1000;
        const isDone = index < done;
        const checked = Math.max(0, Math.min(8, Math.floor(((Date.now() - began) / 1000) * 3)));
        return {
          triageCompanyId: company.triageCompanyId,
          stage: isDone ? 'RANKING' : checked > 0 ? 'CHECKING' : 'LOOKING',
          considered: 14 + index * 3,
          done: isDone ? 9 : checked,
          total: 9,
          startedAt: iso(began),
          finishedAt: isDone ? iso(began + secondsPerCompany * 1000) : null,
        };
      }),
      requestedAt: iso(startedAt - 2000),
      startedAt: iso(startedAt),
      finishedAt: complete ? iso(startedAt + total * secondsPerCompany * 1000) : null,
      error: null,
      lostAfterSeconds: 900,
    };
  };

  const ensureFinished = async (request) => {
    if (!live && !state.companies) state.companies = await defaultCompanies(request);
  };

  return [
    {
      match: api('/executive-sourcing/config'),
      method: 'GET',
      body: {
        enabled: true,
        maxCompaniesPerRun: 10,
        perCompanyChoices: [3, 5, 10],
        defaultPerCompany: 5,
        lostAfterSeconds: 900,
        parallelism: 1,
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing/criteria', { projectId }),
      method: 'GET',
      body: () =>
        state.saved ? { ...state.saved, updatedAt: iso(finishedAt - 20 * MINUTE) } : null,
    },
    {
      match: api('/projects/:projectId/executive-sourcing/criteria', { projectId }),
      method: 'PUT',
      body: (request) => {
        state.saved = { criteria: json(request), source: 'EDITED', briefChanged: false };
        return { ...state.saved, updatedAt: iso(Date.now()) };
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing/criteria/suggest', { projectId }),
      method: 'POST',
      body: async () => {
        await sleep(3500);
        state.saved = { criteria: CRITERIA, source: 'AI', briefChanged: false };
        return { ...state.saved, updatedAt: iso(Date.now()) };
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing/counts', { projectId }),
      method: 'POST',
      body: async (request) => {
        const { triageCompanyIds = [] } = json(request);
        const companies = (await companiesOf(request, triageCompanyIds)).map((company, index) => ({
          ...company,
          searchable: true,
          match: 11 + ((index * 7) % 9),
          onFile: 3 + (index % 3),
          toBuy: 8 + ((index * 7) % 9) - (index % 3),
        }));
        const sum = (field) => companies.reduce((total, company) => total + company[field], 0);
        return {
          counted: true,
          companies,
          levels: [
            { level: 'C_LEVEL', count: Math.ceil(sum('match') * 0.35) },
            { level: 'SENIOR_VP', count: Math.floor(sum('match') * 0.65) },
          ],
          words: [
            { word: 'Controller', count: 2 * companies.length + 1 },
            { word: 'Treasury', count: companies.length },
          ],
          match: sum('match'),
          onFile: sum('onFile'),
          toBuy: sum('toBuy'),
        };
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing/latest', { projectId }),
      method: 'GET',
      body: async (request) => {
        await ensureFinished(request);
        return runOf();
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing', { projectId }),
      method: 'POST',
      status: 202,
      body: async (request) => {
        const { triageCompanyIds = [] } = json(request);
        state.companies =
          triageCompanyIds.length > 0
            ? await companiesOf(request, triageCompanyIds)
            : await defaultCompanies(request);
        state.startedAt = Date.now();
        return runOf();
      },
    },
    {
      match: api('/projects/:projectId/executive-sourcing/suggestions', { projectId }),
      method: 'GET',
      body: async (request) => {
        await ensureFinished(request);
        const run = runOf();
        if (!run) return { companies: [] };
        return {
          companies: run.outcomes.map((result) => {
            const index = state.companies.findIndex(
              (company) => company.triageCompanyId === result.triageCompanyId,
            );
            return {
              triageCompanyId: result.triageCompanyId,
              companyName: result.companyName,
              runId,
              searchedAt: run.finishedAt ?? iso(Date.now()),
              result,
              expired: false,
              people: suggestedPeopleAt(state.companies[index], index),
            };
          }),
        };
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- brief provenance

const PROVENANCE = {
  scalars: {
    department: [
      'high',
      'Reporting to the Group CEO, the CFO leads Group Finance across all operating companies.',
    ],
    locationCity: ['high', 'The role is based at the group head office in Dubai.'],
    locationCountry: ['high', 'The role is based at the group head office in Dubai.'],
    employmentType: ['medium', 'This is a permanent, full-time appointment.'],
    seniority: ['high', 'a C-suite appointment reporting directly to the Group CEO'],
    narrative: [
      'medium',
      'We are looking for a CFO who has run finance for a multi-country consumer business.',
    ],
  },
  context: {
    mandateReason: [
      'high',
      'The current CFO retires in Q2 2027 after fourteen years with the group.',
    ],
    businessDriver: ['medium', 'retires in Q2 2027 after fourteen years'],
  },
};

/**
 * The Position screen's brief as if its fields were read from the attached document: each field wears the
 * sparkle, and hovering it shows "Read from <file>", High or Medium confidence and the quoted passage. The real
 * brief is read and only its sources are changed, plus the document card when none is attached. The receipts the
 * hover reads live in the tab's sessionStorage, so this also seeds that for the project:
 *
 *   const { context } = await signedInContext(browser, { ...login, stubs: briefProvenance({ projectId }) });
 *   await seedProvenanceReceipts(context, { projectId });
 */
export function briefProvenance({ projectId, fileName = 'Halden CFO brief.pdf' } = {}) {
  return [
    {
      match: api('/projects/:projectId/position', { projectId }),
      method: 'GET',
      body: async (request, route) => {
        const response = await route.fetch();
        if (!response.ok()) return undefined;
        const position = await response.json();
        const documentSourced = (fieldSources, keys) =>
          Object.fromEntries([
            ...Object.entries(fieldSources ?? {}),
            ...keys.map((key) => [key, 'DOCUMENT']),
          ]);
        position.details.fieldSources = documentSourced(
          position.details.fieldSources,
          Object.keys(PROVENANCE.scalars),
        );
        position.details.responsibilities = position.details.responsibilities.map((row, index) =>
          index < 4 ? { ...row, source: 'DOCUMENT' } : row,
        );
        position.context.fieldSources = documentSourced(
          position.context.fieldSources,
          Object.keys(PROVENANCE.context),
        );
        position.document ??= {
          fileName,
          contentType: 'application/pdf',
          fileSize: 184_320,
          uploadedAt: iso(Date.now() - 2 * DAY),
        };
        return position;
      },
    },
  ];
}

/** The first four of the seeded CFO brief's responsibilities: the ones briefProvenance marks as read. */
const SEEDED_RESPONSIBILITIES = [
  'Own the group P&L, balance sheet and cash across 40 markets',
  'Lead the annual budget, the three-year plan and the monthly forecast cycle',
  'Prepare the group for a possible listing on the Dubai Financial Market',
  'Lead treasury, tax, risk and internal audit, and the relationships with lenders',
];

/**
 * Seeds the receipts briefProvenance's markers read for confidence and quote: `lightmove.position.receipts.<id>`
 * in sessionStorage, stamped with the document's name. Call on the context before the first page opens; pass the
 * marked responsibilities' texts when the brief is not the seeded one. Open the brief at `?step=brief`.
 */
export async function seedProvenanceReceipts(
  context,
  { projectId, fileName = 'Halden CFO brief.pdf', responsibilities = SEEDED_RESPONSIBILITIES },
) {
  const scalarsOf = (entries) =>
    Object.fromEntries(
      Object.entries(entries).map(([key, [confidence, snippet]]) => [
        key,
        { previousValue: null, previousSource: 'TEMPLATE', confidence, snippet },
      ]),
    );
  const appended = Object.fromEntries(
    responsibilities.map((text, index) => [
      text,
      { confidence: index % 3 === 2 ? 'medium' : 'high', snippet: text },
    ]),
  );
  const receipts = {
    brief: {
      fileName,
      scalars: { ...scalarsOf(PROVENANCE.scalars), ...scalarsOf(PROVENANCE.context) },
      lists: { responsibilities: { dropped: [], appended } },
    },
  };
  await context.addInitScript(
    ([key, value]) => {
      try {
        sessionStorage.setItem(key, value);
      } catch {
        // A storage-less page still shows the sparkle, without the quote.
      }
    },
    [`lightmove.position.receipts.${projectId}`, JSON.stringify({ fileName, receipts })],
  );
}

// ---------------------------------------------------------------------------------------------- assistant

const universe = (id, companyName, country, employees) => ({
  apolloAccountId: id,
  companyName,
  country,
  employees,
  logoUrl: null,
  stage: null,
});

const ASSISTANT_COMPANIES = [
  universe('docs0053', 'Majd Consumer Group', 'Saudi Arabia', 13900),
  universe('docs0024', 'Ardh Consumer Holding', 'Saudi Arabia', 9800),
  universe('docs0038', 'Calder Brands', 'United Arab Emirates', 6400),
  universe('docs0072', 'Rawda Personal Care', 'Saudi Arabia', 5000),
  universe('docs0029', 'Sharq Industries', 'Saudi Arabia', 3600),
  universe('docs0059', 'Shifa Consumer Health', 'Saudi Arabia', 3500),
];

const ASSISTANT_QUESTION =
  'Which household and personal care groups in the GCC are of a similar size to Halden?';

function assistantTurn(threadId, createdAt) {
  return {
    id: `docs-turn-${threadId}`,
    threadId,
    question: ASSISTANT_QUESTION,
    answer: [
      'Six groups in the universe make household or personal care brands in the GCC and employ between 3,000 and 14,000 people, the band Halden sits in.',
      '',
      '- **Majd Consumer Group** and **Ardh Consumer Holding** are the closest match: multi-brand household groups run from Saudi Arabia, each with a regional finance function.',
      '- **Calder Brands** is the only one headquartered in the UAE.',
      '- **Rawda Personal Care**, **Sharq Industries** and **Shifa Consumer Health** are smaller, single-category businesses; their finance leads are likely a step below CFO.',
      '',
      'None of them is on this position yet.',
    ].join('\n'),
    steps: [
      { label: 'Searching consumer goods companies in the GCC', detail: '38 matched' },
      { label: 'Narrowing to household and personal care', detail: '11 matched' },
      { label: 'Comparing headcount with Halden Consumer Group', detail: '6 within range' },
    ],
    proposal: {
      title: 'Household and personal care groups of Halden’s size',
      companies: ASSISTANT_COMPANIES,
    },
    questions: [],
    proposalAccepted: null,
    proposedChanges: [],
    changesApplied: null,
    handoffs: [],
    createdAt,
  };
}

/**
 * The Strategy screen's AI Research panel: the starters, a finished answer with six suggested companies from the
 * universe (asking anything gives it), and a History list. The answer arrives as the same event stream the
 * server sends (started, step, proposal, done), in one body.
 */
export function assistant({ projectId } = {}) {
  const threadId = 'docs-thread-1';
  const askedAt = iso(Date.now() - 4 * MINUTE);
  return [
    {
      match: api('/projects/:projectId/assistant/starters', { projectId }),
      method: 'GET',
      body: {
        sectorAssumed: false,
        starters: [
          { kind: 'SECTOR', prompt: ASSISTANT_QUESTION },
          {
            kind: 'ADJACENT',
            prompt: 'Which dairy and food groups in Saudi Arabia have a finance team of over 50?',
          },
          {
            kind: 'SIZE',
            prompt: 'Find family-owned consumer groups in the UAE with revenue above AED 3bn.',
          },
        ],
      },
    },
    {
      match: api('/projects/:projectId/assistant/threads', { projectId }),
      method: 'GET',
      body: [
        { id: threadId, title: ASSISTANT_QUESTION, updatedAt: askedAt },
        {
          id: 'docs-thread-2',
          title: 'Food manufacturers in Qatar and Oman with a listed parent',
          updatedAt: iso(Date.now() - 2 * DAY),
        },
        {
          id: 'docs-thread-3',
          title: 'Retail groups in Riyadh that came through an IPO since 2020',
          updatedAt: iso(Date.now() - 5 * DAY),
        },
      ],
    },
    {
      match: api('/assistant/threads/:threadId'),
      method: 'GET',
      body: (request) => {
        const id = segmentAfter(request, 'threads');
        const turn = assistantTurn(id, askedAt);
        return { id, title: turn.question, projectId: projectId ?? null, turns: [turn] };
      },
    },
    {
      match: api('/projects/:projectId/assistant/ask', { projectId }),
      method: 'POST',
      contentType: 'text/event-stream',
      body: async (request) => {
        const asked = json(request);
        const id = asked.threadId ?? threadId;
        const turn = {
          ...assistantTurn(id, iso(Date.now())),
          question: asked.question ?? ASSISTANT_QUESTION,
        };
        await sleep(1200);
        return sse([
          ['started', { threadId: id }],
          ...turn.steps.map((step, index) => ['step', { ...step, index, done: true }]),
          ['proposal', turn.proposal],
          ['done', turn],
        ]);
      },
    },
    {
      match: api('/assistant/turns/:turnId/accept'),
      method: 'POST',
      body: (request) => ({ added: (json(request).companyIds ?? []).length, skipped: 0 }),
    },
  ];
}

// ---------------------------------------------------------------------------------------------- sequences

/** An opener in the consultant's voice, from what the record says of the executive's career. */
function openerFor(candidate, index) {
  const [current, previous] = candidate?.career ?? [];
  const company = current?.company ?? candidate?.companyName ?? 'your group';
  const title = current?.title ?? candidate?.title ?? 'your role';
  if (previous?.company && index % 3 === 0) {
    return `Your move from ${previous.title ?? 'finance'} at ${previous.company} to ${title} at ${company} is very close to the path our client's board has described for this role.`;
  }
  if (index % 3 === 1) {
    return `I have followed how ${company} has grown across the Gulf, and the finance function you have built as ${title} is exactly the scale our client needs next.`;
  }
  return `Running finance as ${title} at ${company} gives you the multi-market, consumer-facing background this search keeps coming back to.`;
}

const FALLBACK_SEQUENCE = {
  id: 'docs-sequence-cfo',
  name: 'CFO first approach',
  steps: [
    {
      delayWorkingDays: 0,
      subject: 'A CFO role in the Gulf',
      body: 'Dear {{firstName}},\n\n{{opener}}\n\nI am leading a confidential search for the {{positionTitle}} of a consumer group based in Dubai, and would value twenty minutes with you this week or next.\n\nBest regards,\n{{senderFirstName}}',
      sendTime: null,
    },
    {
      delayWorkingDays: 3,
      subject: null,
      body: 'Dear {{firstName}},\n\nA short follow-up to my note: happy to share more on the role whenever suits you.\n\n{{senderFirstName}}',
      sendTime: null,
    },
  ],
  schedule: {
    days: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
    windowStart: '08:30',
    windowEnd: '17:30',
  },
  createdByName: 'Eleanor Whitfield',
  enrolledCount: 0,
  sentCount: 0,
  repliedCount: 0,
  updatedAt: '2026-11-20T09:00:00Z',
};

/**
 * Add to sequence's Review step: an AI-drafted opener for every executive reviewed, written from their record. A
 * position with no sequence is offered "CFO first approach", so the dialog can be shown; seed a real one to Start.
 */
export function sequenceEnrol({ projectId } = {}) {
  return [
    ...mailboxConnected(),
    {
      // Only where the position has no sequence of its own: the dialog then has one to pick. Start would refuse it.
      match: api('/projects/:projectId/outreach/sequences', { projectId }),
      method: 'GET',
      body: async (request, route) => {
        const response = await route.fetch();
        const real = response.ok() ? await response.json() : null;
        if (real?.sequences?.length) return real;
        return { sequences: [FALLBACK_SEQUENCE] };
      },
    },
    {
      match: api('/projects/:projectId/outreach/openers', { projectId }),
      method: 'POST',
      body: async (request) => {
        const project = segmentAfter(request, 'projects');
        const { candidateIds = [] } = json(request);
        await sleep(900);
        const openers = await Promise.all(
          candidateIds.map(async (candidateId, index) => ({
            candidateId,
            opener: openerFor(await candidateOf(request, project, candidateId), index),
            promptVersion: 3,
          })),
        );
        return { openers };
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- notetaker

const NEXT_MEETING = 'docs-meeting-next';
const PAST_MEETING = 'docs-meeting-past';
const NEXT_RECORDING = 'docs-recording-next';
const PAST_RECORDING = 'docs-recording-past';
export const LIVE_RECORDING = 'docs-recording-live';

/** The past call as it was said, `[seconds in, voice, words]`; the call's changes quote these lines. */
function pastCallScript(executive, consultant) {
  const me = consultant.fullName.split(/\s+/)[0];
  const they = executive.firstName;
  return [
    [
      0,
      'team',
      `Thanks for making the time, ${they}. As I said in my note, this is an early conversation about a CFO role with a consumer group here in the Gulf.`,
    ],
    [
      31,
      'exec',
      `Happy to talk. I should say up front I'm not actively looking, but I'm always interested in the right thing.`,
    ],
    [
      74,
      'team',
      `Of course. Could you start with where you are today, and what the role at ${executive.company} covers?`,
    ],
    [
      92,
      'exec',
      `I run group finance: reporting, treasury, tax and FP&A, with a team of about ninety across four countries.`,
    ],
    [
      198,
      'exec',
      `We moved to Dubai in the summer, so I commute to the office three days a week now.`,
    ],
    [
      247,
      'team',
      `That helps. The role I'm calling about is based in Dubai, reporting to the group CEO.`,
    ],
    [
      402,
      'exec',
      `My contract has three months' notice, and the board would want a proper handover, so realistically it's a quarter.`,
    ],
    [530, 'team', `Understood. Can I ask what your current package looks like, roughly?`],
    [
      665,
      'exec',
      `Base is one point six five, the bonus has paid out around seven hundred thousand, and housing and schooling come to about thirty-five a month.`,
    ],
    [
      867,
      'exec',
      `I've built the team and the reporting. What I haven't done yet is take a company to market, and that's what would make me move.`,
    ],
    [1004, 'team', `That's very much what this group has in mind over the next two years.`],
    [
      1131,
      'exec',
      `If the role needed me in Riyadh for the first year, the family would come with me. We've talked about it before.`,
    ],
    [
      1270,
      'exec',
      `To move I'd want to be nearer one point nine on base, and something long-term that's tied to the listing.`,
    ],
    [1398, 'team', `That's useful, thank you. I'll take that back and come back to you this week.`],
    [
      1656,
      'exec',
      `Could you send me something on the board and the timeline before we speak again?`,
    ],
    [1689, 'team', `I will, ${they}. Thanks again, ${me} here if anything comes up before then.`],
  ];
}

const said = (script, seconds) => script.find(([at]) => at === seconds)?.[2] ?? null;
const emptyValue = {
  text: null,
  city: null,
  country: null,
  currency: null,
  baseSalary: null,
  bonus: null,
  allowances: null,
  working: null,
};
const value = (fields) => ({ ...emptyValue, ...fields });

function callSuggestions(executive, consultant) {
  const script = pastCallScript(executive, consultant);
  const suggestion = (id, kind, suggested, current, seconds) => ({
    id: `docs-change-${id}`,
    kind,
    status: 'PENDING',
    value: value(suggested),
    current: current && value(current),
    said: said(script, seconds),
    at: callTime(seconds),
    available: true,
    edited: false,
    was: null,
    appliedAt: null,
    appliedBy: null,
  });
  return [
    suggestion(1, 'NOTICE_PERIOD', { text: '3 months' }, { text: '1 month' }, 402),
    suggestion(
      2,
      'CURRENT_PACKAGE',
      {
        currency: executive.currency,
        baseSalary: 1_650_000,
        bonus: 700_000,
        allowances: 420_000,
        working: 'Allowances: 35,000 a month × 12',
      },
      { currency: executive.currency, baseSalary: 1_500_000, bonus: 600_000 },
      665,
    ),
    suggestion(
      3,
      'LOCATION',
      { city: 'Dubai', country: 'United Arab Emirates' },
      { city: executive.city, country: executive.country },
      198,
    ),
    suggestion(4, 'OPEN_TO_RELOCATE', { text: 'Open to relocate' }, null, 1131),
    suggestion(
      5,
      'MOTIVATION',
      {
        text: 'Wants to take a company through a listing as its CFO; has built the team and the reporting in the current role and sees a listing as the step that would justify a move.',
      },
      null,
      867,
    ),
    suggestion(
      6,
      'EXPECTED_PACKAGE',
      {
        text: `Around ${executive.currency} 1.9m base, with a long-term incentive tied to the listing.`,
      },
      null,
      1270,
    ),
    suggestion(
      7,
      'TASK',
      { text: `Send ${executive.firstName} the board overview and the listing timeline` },
      null,
      1656,
    ),
  ];
}

function meetingTimes(live) {
  const tomorrow = shift(localDate(), 1);
  const pastDay = shift(localDate(), -2);
  const nextStart = live ? Date.now() - 14 * MINUTE : Date.parse(at(tomorrow, '11:00'));
  return {
    next: { startsAt: iso(nextStart), endsAt: iso(nextStart + 45 * MINUTE) },
    past: { startsAt: at(pastDay, '16:00'), endsAt: at(pastDay, '16:30') },
  };
}

const recording = (fields) => ({
  meetingId: null,
  title: null,
  status: 'SCHEDULED',
  failureReason: null,
  hasTranscript: false,
  retryable: false,
  noteId: null,
  suggestionsAsked: false,
  pendingSuggestions: 0,
  appliedSuggestions: 0,
  foundSuggestions: 0,
  suggesting: false,
  liveCopilot: false,
  liveStatus: null,
  mayChangeCopilot: true,
  joinAt: null,
  recordingStartedAt: null,
  endRequested: false,
  recordingAvailableUntil: null,
  mayDownloadRecording: false,
  ...fields,
});

/**
 * The executive drawer's Outreach tab with the Notetaker: a call tomorrow with its video link, whose ⋯ →
 * "Notetaker & questions…" shows Join at start and Live copilot both on; and a call two days ago with its notes
 * filed (the Meeting notes in the timeline), its Transcript, and seven "Changes from the call" to review, each
 * with the executive's words and when in the call they said them. `live: true` puts the next call in progress
 * instead, recording with the live copilot, so the drawer offers its Copilot tab (pair with `copilotLive`).
 * Includes `mailboxConnected` and `interviewPlan`.
 */
export function notetaker({ projectId, candidateId, live = false } = {}) {
  const ids = { projectId, candidateId };
  const base = '/projects/:projectId/outreach/candidates/:candidateId';
  const titleOf = (executive, kind) => `${executive.fullName} · ${kind}`;

  const meetingsBody = async (request) => {
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'candidates');
    const [executive, consultant] = [
      await executiveOf(request, project, candidate),
      await consultantOf(request),
    ];
    const times = meetingTimes(live);
    const meeting = (id, kind, span, upcoming) => ({
      id,
      title: titleOf(executive, kind),
      ...span,
      ownerUserId: consultant.userId,
      ownerName: consultant.fullName,
      ownerAvatarUrl: consultant.avatarUrl,
      joinUrl: upcoming ? 'https://meet.example/halden-cfo-second' : null,
      videoProvider: 'Google Meet',
      viaLink: false,
      bookedInUncava: true,
      editable: upcoming,
    });
    return {
      upcoming: [meeting(NEXT_MEETING, 'Second conversation', times.next, true)],
      past: [meeting(PAST_MEETING, 'First conversation', times.past, false)],
    };
  };

  const notetakerBody = async (request) => {
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'candidates');
    const executive = await executiveOf(request, project, candidate);
    const times = meetingTimes(live);
    const next = live
      ? recording({
          id: LIVE_RECORDING,
          meetingId: NEXT_MEETING,
          title: titleOf(executive, 'Second conversation'),
          ...times.next,
          status: 'RECORDING',
          liveCopilot: true,
          liveStatus: 'LISTENING',
          recordingStartedAt: iso(Date.parse(times.next.startsAt) + MINUTE),
        })
      : recording({
          id: NEXT_RECORDING,
          meetingId: NEXT_MEETING,
          title: titleOf(executive, 'Second conversation'),
          ...times.next,
          liveCopilot: true,
          joinAt: iso(Date.parse(times.next.startsAt) - MINUTE),
        });
    const past = recording({
      id: PAST_RECORDING,
      meetingId: PAST_MEETING,
      title: titleOf(executive, 'First conversation'),
      ...times.past,
      status: 'DONE',
      hasTranscript: true,
      noteId: 'docs-note-past-call',
      suggestionsAsked: true,
      pendingSuggestions: 7,
      foundSuggestions: 7,
      recordingStartedAt: iso(Date.parse(times.past.startsAt) + 40_000),
    });
    return {
      offered: true,
      recordings: [next, past],
      recordableMeetingIds: live ? [] : [NEXT_MEETING],
      callDayMeetingIds: live ? [NEXT_MEETING] : [],
    };
  };

  const transcriptBody = async (request) => {
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'candidates');
    const [executive, consultant] = [
      await executiveOf(request, project, candidate),
      await consultantOf(request),
    ];
    const startsAt = meetingTimes(live).past.startsAt;
    return {
      recordingId: segmentAfter(request, 'notetaker'),
      title: titleOf(executive, 'First conversation'),
      startsAt,
      lines: pastCallScript(executive, consultant).map(([seconds, voice, text]) => ({
        at: iso(Date.parse(startsAt) + seconds * 1000),
        speaker: voice === 'team' ? consultant.fullName : executive.fullName,
        text,
      })),
    };
  };

  const suggestionsBody = async (request) => {
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'candidates');
    const [executive, consultant] = [
      await executiveOf(request, project, candidate),
      await consultantOf(request),
    ];
    return {
      recordingId: segmentAfter(request, 'notetaker'),
      title: titleOf(executive, 'First conversation'),
      startsAt: meetingTimes(live).past.startsAt,
      asked: true,
      mayAskAgain: false,
      suggesting: false,
      suggestions: callSuggestions(executive, consultant),
    };
  };

  /** The Meeting notes the Notetaker filed, added to the real conversation so the timeline pairs them with the call. */
  const conversationBody = async (request, route) => {
    const response = await route.fetch();
    if (!response.ok()) return undefined;
    const conversation = await response.json();
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'conversations');
    const [executive, consultant] = [
      await executiveOf(request, project, candidate),
      await consultantOf(request),
    ];
    const { past } = meetingTimes(live);
    const filedAt = iso(Date.parse(past.endsAt) + 4 * MINUTE);
    const note = {
      id: 'docs-note-past-call',
      kind: 'meeting',
      body: [
        `**Summary.** First conversation with ${executive.fullName}, ${executive.title} at ${executive.company}. Not actively looking, but open to a CFO role that includes taking a company to market.`,
        '',
        '**Notice and package.** Three months’ notice. Current base 1.65m with a bonus of about 700k and allowances of 35k a month; would want nearer 1.9m base and a long-term incentive tied to a listing.',
        '',
        '**Location.** Now lives in Dubai and commutes to Abu Dhabi; would relocate to Riyadh for the first year if the role needed it.',
        '',
        `**Next step.** ${consultant.fullName.split(/\s+/)[0]} to send an overview of the board and the listing timeline before the second conversation.`,
      ].join('\n'),
      format: 'markdown',
      pinned: false,
      projectId: project,
      projectTitle: 'Chief Financial Officer',
      authorUserId: consultant.userId,
      authorName: consultant.fullName,
      authorAvatarUrl: consultant.avatarUrl,
      createdAt: filedAt,
      editedAt: null,
      editedByName: null,
      editable: true,
      occurredAt: past.startsAt,
      title: titleOf(executive, 'First conversation'),
      meetingId: PAST_MEETING,
      recordingId: PAST_RECORDING,
      outcome: null,
    };
    conversation.events = [
      { type: 'NOTE', at: filedAt, note },
      ...(conversation.events ?? []).filter((event) => event.note?.id !== note.id),
    ];
    return conversation;
  };

  return [
    ...mailboxConnected(),
    ...interviewPlan(ids),
    { match: api(`${base}/meetings`, ids), method: 'GET', body: meetingsBody },
    { match: api(`${base}/notetaker`, ids), method: 'GET', body: notetakerBody },
    {
      match: api(`${base}/notetaker/:recordingId/transcript`, ids),
      method: 'GET',
      body: transcriptBody,
    },
    {
      match: api(`${base}/notetaker/:recordingId/suggestions`, ids),
      method: 'GET',
      body: suggestionsBody,
    },
    {
      match: api('/projects/:projectId/outreach/conversations/:candidateId', ids),
      method: 'GET',
      body: conversationBody,
    },
  ];
}

// ---------------------------------------------------------------------------------------------- interview plan

/** The interview plan's questions, by competency and by what the record is missing. */
async function planOf(request, projectId, candidateId, meetingId) {
  const executive = await executiveOf(request, projectId, candidateId);
  const competencies = await competenciesOf(request, projectId);
  const fitQuestion = (competency, index) => ({
    id: `docs-question-fit-${index + 1}`,
    section: 'FIT',
    panel: competency.panel,
    competency: competency.name,
    gap: null,
    text: FIT_QUESTIONS[index % FIT_QUESTIONS.length](competency.name, executive),
    listenFor:
      'A specific example with the scale, what they did themselves, and what changed because of it.',
    why: `${competency.name} carries ${competency.weight}% of its panel and the record holds no example of it yet.`,
    included: index < 6,
    source: 'AI',
  });
  const gaps = [
    [
      'NOTICE',
      `What notice period are you on at ${executive.company}, and how much handover would your board expect?`,
      'Months, and whether garden leave or a non-compete applies.',
    ],
    [
      'EXPECTED_PACKAGE',
      'What would a move need to look like financially, base and long-term incentive?',
      'A figure or a range, and what they would trade for a listing incentive.',
    ],
    [
      'RELOCATION',
      'If the role asked for time in Riyadh in the first year, how would that sit with you and your family?',
      'A clear yes, no or condition.',
    ],
  ];
  return {
    meetingId,
    title: 'Second conversation',
    startsAt: meetingTimes(false).next.startsAt,
    drafted: true,
    savedAt: null,
    savedByName: null,
    competencies: competencies.map((competency, index) => ({
      ...competency,
      evidenced: index === 0 || index === 5,
    })),
    missing: gaps.map(([gap]) => gap),
    questions: [
      ...competencies.slice(0, 6).map(fitQuestion),
      ...gaps.map(([gap, text, listenFor], index) => ({
        id: `docs-question-gap-${index + 1}`,
        section: 'GAP',
        panel: null,
        competency: null,
        gap,
        text,
        listenFor,
        why: 'Missing on the record.',
        included: true,
        source: 'AI',
      })),
      {
        id: 'docs-question-clarify-1',
        section: 'CLARIFY',
        panel: null,
        competency: null,
        gap: null,
        text: `Your profile shows ${executive.career.length > 1 ? 'two moves in five years' : 'a long run in one group'} — what made each the right time?`,
        listenFor: 'Whether the moves were pulled by opportunity or pushed by circumstance.',
        why: 'The career history leaves the reasons for each move open.',
        included: true,
        source: 'AI',
      },
      {
        id: 'docs-question-clarify-2',
        section: 'CLARIFY',
        panel: null,
        competency: null,
        gap: null,
        text: 'Which of your direct reports would be ready to step into your role today?',
        listenFor: 'Names and what they would still need, as a read on how they build a team.',
        why: 'Checks what the first call said about the team they built.',
        included: false,
        source: 'AI',
      },
    ],
  };
}

const FIT_QUESTIONS = [
  () =>
    `Walk me through the last three-year plan you built: where did it change the business's choices?`,
  () =>
    `Tell me about a reporting or controls problem you found and fixed as the accountable executive.`,
  () =>
    `How have you funded growth: banks, a bond, or the market, and what would you do differently?`,
  () => `Describe a deal you led from the first model to the integration. What went wrong?`,
  () => `Give me an example of a strategy you shaped with the CEO rather than executed for them.`,
  (_, executive) =>
    `How do you prepare for a board that disagrees with you? An example from ${executive.company}, ideally.`,
  () => `Who is the best person you have hired, and how did you find them?`,
  () => `Tell me about a change your finance team resisted, and how you brought them with you.`,
];

/** The Interview plan dialog (a call's ⋯ → Prepare questions): Fit for the role, Fill the gaps, Clarify, and "Missing on record". */
export function interviewPlan({ projectId, candidateId } = {}) {
  const path = api(
    '/projects/:projectId/outreach/candidates/:candidateId/meetings/:meetingId/plan',
    { projectId, candidateId },
  );
  const body = (request) =>
    planOf(
      request,
      segmentAfter(request, 'projects'),
      segmentAfter(request, 'candidates'),
      segmentAfter(request, 'meetings'),
    );
  return [
    { match: path, method: 'GET', body },
    { match: path, method: 'POST', body },
    {
      match: path,
      method: 'PUT',
      body: async (request) => {
        const consultant = await consultantOf(request);
        return {
          ...(await body(request)),
          questions: json(request).questions ?? [],
          savedAt: iso(Date.now()),
          savedByName: consultant.fullName,
        };
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- live copilot

/**
 * The live copilot of a call in progress, 14 minutes in: coverage per competency (Not yet / Touched, no example /
 * Evidenced), the record's gaps under "To find out", the plan's questions, the transcript and "Last said". Read
 * by polling GET …/copilot?after=n; the …/copilot/stream event stream only says when to read again, and is
 * answered with `connected`; after the first seconds each reconnect is held for 45 s so the page does not spin.
 * Open `/copilot/<projectId>/<candidateId>/docs-recording-live`, or the drawer's Copilot tab with
 * `notetaker({ live: true })`.
 */
export function copilotLive({ projectId, candidateId, recordingId = LIVE_RECORDING } = {}) {
  const base = `/projects/:projectId/outreach/candidates/:candidateId/notetaker/${recordingId}/copilot`;
  const ids = { projectId, candidateId };
  let firstStreamAt = null;

  const copilotBody = async (request) => {
    const project = segmentAfter(request, 'projects');
    const candidate = segmentAfter(request, 'candidates');
    const [executive, consultant] = [
      await executiveOf(request, project, candidate),
      await consultantOf(request),
    ];
    const competencies = await competenciesOf(request, project);
    const { next } = meetingTimes(true);
    const recordingStartedAt = Date.parse(next.startsAt) + MINUTE;
    const plan = await planOf(request, project, candidate, NEXT_MEETING);
    const states = [
      'EVIDENCED',
      'TOUCHED',
      'NOT_YET',
      'EVIDENCED',
      'TOUCHED',
      'EVIDENCED',
      'NOT_YET',
      'NOT_YET',
    ];
    const quotes = [
      [
        '04:12',
        'We rebuilt the three-year plan around cash, not revenue, and it’s why we stopped two of the five expansions.',
      ],
      ['09:40', 'Treasury sits with me, and we refinanced the group facility last year.'],
      null,
      [
        '11:58',
        'I led the integration of the two bottling businesses, from the first model through to one ledger.',
      ],
      ['06:20', 'I spend a lot of time with the CEO on where we play.'],
      [
        '13:05',
        'When the audit committee pushed back on the impairment, I took them through it line by line before the meeting.',
      ],
      null,
      null,
    ];
    const line = (seq, seconds, voice, text) => ({
      seq,
      at: iso(recordingStartedAt + seconds * 1000),
      speaker: voice === 'team' ? consultant.fullName : executive.fullName,
      text,
      team: voice === 'team',
      executive: voice === 'exec',
      you: voice === 'team',
    });
    const lines = [
      line(
        1,
        610,
        'team',
        'Let’s talk about the board. How do you handle a board that disagrees with you?',
      ),
      line(
        2,
        625,
        'exec',
        'Preparation, mostly. I would rather the argument happen before the meeting than in it.',
      ),
      line(
        3,
        718,
        'exec',
        'I led the integration of the two bottling businesses, from the first model through to one ledger.',
      ),
      line(
        4,
        785,
        'exec',
        'When the audit committee pushed back on the impairment, I took them through it line by line before the meeting.',
      ),
      line(5, 812, 'team', 'And on notice: what are you on today?'),
      line(6, 830, 'exec', 'Three months, and they would want me to see the year end through.'),
    ];
    return {
      recordingId,
      title: 'Second conversation',
      candidateName: executive.fullName,
      startsAt: next.startsAt,
      recordingStartedAt: iso(recordingStartedAt),
      status: 'RECORDING',
      liveStatus: 'LISTENING',
      coach: 'RUNNING',
      stoppedByName: null,
      mayStop: true,
      coverage: competencies.map((competency, index) => ({
        panel: competency.panel,
        competency: competency.name,
        weight: competency.weight,
        state: states[index % states.length],
        quote: quotes[index % quotes.length]?.[1] ?? null,
        at: quotes[index % quotes.length]?.[0] ?? null,
      })),
      gaps: [
        { gap: 'NOTICE', heard: true, at: '13:50' },
        { gap: 'EXPECTED_PACKAGE', heard: false, at: null },
        { gap: 'RELOCATION', heard: false, at: null },
      ],
      plan: plan.questions
        .filter((question) => question.included)
        .map((question, index) => ({
          id: question.id,
          section: question.section,
          competency: question.competency,
          text: question.text,
          asked: index < 4,
        })),
      lines,
      speaking: [
        line(
          7,
          846,
          'exec',
          'On the package, I think the honest answer is that it depends on the long-term',
        ),
      ],
      lastSeq: lines.length,
      viewers: [
        {
          userId: consultant.userId,
          name: consultant.fullName,
          avatarUrl: consultant.avatarUrl,
          you: true,
        },
      ],
    };
  };

  return [
    { match: api(base, ids), method: 'GET', body: copilotBody },
    {
      match: api(`${base}/stream`, ids),
      method: 'GET',
      contentType: 'text/event-stream',
      body: async () => {
        // A stream that ends is reconnected at once. The first few seconds answer quickly (a dev build mounts the
        // window twice, and the first stream is dropped); after that each reconnect is held, so the page reads, not spins.
        firstStreamAt ??= Date.now();
        await sleep(Date.now() - firstStreamAt < 3000 ? 400 : 45_000);
        return sse([['connected', {}]]);
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------- assess with AI

const REPORT = {
  careerSummary: (executive) =>
    `${executive.title} at ${executive.company}, leading group finance across several markets. Earlier roles built the reporting and controls foundation the brief asks for.`,
  coreValue: () =>
    'Has run finance for a multi-country consumer business of comparable scale, with treasury and M&A in the role.',
  concerns: () =>
    'No listing yet as the accountable CFO; board exposure has been as a regular attendee rather than a director.',
  workingStyle: () =>
    'Prepares thoroughly and prefers to settle disagreements before the meeting; builds teams by promoting from within.',
  motivation: () =>
    'Wants to take a company to market as its CFO, and sees a listing as the step that would make a move worthwhile.',
};

const EVIDENCE = [
  'Rebuilt the three-year plan around cash generation, which led the group to stop two of five planned expansions.',
  'Accountable executive for IFRS group reporting and the external audit for five years, with no qualified opinions.',
  'Refinanced the group facility last year; has not yet led a bond or an equity raise.',
  'Led the integration of two acquired businesses from the first model to a single ledger.',
  'Shapes strategy with the CEO on where the group competes, beyond running the finance function.',
  'Briefs the audit committee ahead of contentious items; credible with non-executives.',
  'Built a finance team of about ninety across four countries, mostly promoted from within.',
  'Brought the finance team through a move to shared services with low attrition.',
];

/**
 * Assess with AI on an executive's Assessment: the real scorecard with every unscored criterion scored and given
 * evidence, and every empty report section written, each wearing the AI's sparkle until a consultant changes it.
 * Also turns the workspace's Draft assessments control on. The button needs an executive with criteria still open.
 */
export function assessWithAi({ projectId, candidateId } = {}) {
  return [
    {
      // The workspace's "Draft assessments" AI control, on for the screen whatever Settings holds.
      match: api('/workspace'),
      method: 'GET',
      body: async (_request, route) => {
        const response = await route.fetch();
        if (!response.ok()) return undefined;
        const workspace = await response.json();
        return { ...workspace, aiControls: { ...workspace.aiControls, draftAssessments: true } };
      },
    },
    {
      match: api('/projects/:projectId/candidates/:candidateId/assessment/ai', {
        projectId,
        candidateId,
      }),
      method: 'POST',
      body: async (request, route) => {
        const response = await route.fetch({
          url: request.url().replace(/\/ai(\?.*)?$/, ''),
          method: 'GET',
        });
        if (!response.ok()) return undefined;
        const scorecard = await response.json();
        const executive = await executiveOf(
          request,
          segmentAfter(request, 'projects'),
          segmentAfter(request, 'candidates'),
        );
        await sleep(1500);
        let drafted = 0;
        for (const panel of scorecard.panels) {
          for (const criterion of panel.criteria) {
            if (criterion.score !== null) continue;
            criterion.score = [8, 9, 6, 7, 8, 7, 9, 6][drafted % 8];
            criterion.evidence = EVIDENCE[drafted % EVIDENCE.length];
            criterion.aiDrafted = true;
            drafted += 1;
          }
          for (const criterion of panel.criteria) {
            criterion.points =
              criterion.score === null
                ? 0
                : Math.round((criterion.score / 10) * criterion.maxPoints * 10) / 10;
          }
          const scored = panel.criteria.filter((criterion) => criterion.score !== null);
          panel.scoredCount = scored.length;
          panel.points =
            Math.round(scored.reduce((total, criterion) => total + criterion.points, 0) * 10) / 10;
          panel.average = scored.length
            ? Math.round(
                (scored.reduce((total, criterion) => total + criterion.score, 0) / scored.length) *
                  10,
              ) / 10
            : null;
        }
        scorecard.scoredCount = scorecard.panels.reduce(
          (total, panel) => total + panel.scoredCount,
          0,
        );
        scorecard.overall = Math.round(
          scorecard.panels.reduce((total, panel) => total + panel.points, 0),
        );
        const written = [];
        for (const [section, write] of Object.entries(REPORT)) {
          if (scorecard.report[section]) continue;
          scorecard.report[section] = write(executive);
          written.push(section);
        }
        scorecard.reportAiDrafted = [
          ...new Set([...(scorecard.reportAiDrafted ?? []), ...written]),
        ];
        scorecard.aiDraftedAt = iso(Date.now());
        return scorecard;
      },
    },
  ];
}

/**
 * What Claude asks for on the consent screen. A verified app is read from its own site, which a local
 * stack does not fetch.
 */
export const claudeConsent = () => [
  {
    match: '**/api/v1/oauth/consent-context*',
    body: {
      clientId: 'https://claude.ai/oauth/client-metadata',
      clientName: 'Claude',
      clientKind: 'CIMD',
      clientHost: 'claude.ai',
      verified: true,
      clientUri: 'https://claude.ai',
      logoUri: null,
      redirectHost: 'claude.ai',
      requestedScopes: [
        'projects:read',
        'projects:write',
        'companies:read',
        'companies:write',
        'candidates:read',
        'candidates:write',
        'tasks:read',
        'tasks:write',
        'meetings:read',
        'meetings:write',
        'people:read',
        'people:write',
        'notes:read',
        'notes:write',
        'documents:read',
        'candidates.contacts:read',
        'candidates.compensation:read',
        'candidates.demographics:read',
      ],
      workspaces: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          name: 'Meridian Search Partners',
          eligible: true,
          changesAllowed: true,
        },
      ],
    },
  },
];
