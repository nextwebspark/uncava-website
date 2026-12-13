import type { FaqEntry } from './faq';
import { buyerQuestions } from './faq';
import type { StaticPageMeta } from './pages';
import { staticPages } from './pages';

/**
 * The country pages. Each claim about Uncava comes from what the docs describe (compensation,
 * position report, assistant, workspace settings, privacy policy); the market context stays
 * qualitative, with no figures, so nothing here needs a source the site cannot show.
 */

export interface MarketPoint {
  readonly title: string;
  readonly body: string;
}

export interface GulfMarket {
  readonly page: StaticPageMeta;
  readonly breadcrumb: string;
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly muted: string;
    readonly intro: string;
  };
  readonly context: {
    readonly title: string;
    readonly muted: string;
    readonly intro: string;
    readonly points: readonly MarketPoint[];
  };
  readonly cta: { readonly title: string; readonly body: string };
  readonly questions: readonly FaqEntry[];
}

const hostingAnswer =
  'In the European Union. Uncava is operated by a company registered in the United Arab Emirates, and the service and its data are hosted in the EU. The sub-processors page lists every vendor and where it processes data.';

const sharedEvidence: MarketPoint = {
  title: 'Evidence the client can read',
  body: 'Mapping progress, the shape of the market and remuneration go to the client or hiring manager as report chapters by link. Notes, assessments and the ranking stay with your team.',
};

export const uaeMarket: GulfMarket = {
  page: staticPages.executiveSearchUae,
  breadcrumb: 'UAE',
  hero: {
    eyebrow: 'Executive search software · UAE',
    title: 'Executive search software',
    muted: 'for the UAE.',
    intro:
      'Uncava gives search firms and in-house talent teams in Dubai, Abu Dhabi and across the Emirates one workspace for the whole search: the brief, the market map, the people, the assessment and the shortlist report.',
  },
  context: {
    title: 'Built for how senior hiring works in the UAE.',
    muted: 'A regional market, mapped properly.',
    intro:
      'Leadership searches in the Emirates draw on a regional, internationally mobile talent pool. These are the parts of the work Uncava is built to carry.',
    points: [
      {
        title: 'Map the region, not one city',
        body: 'A UAE mandate rarely stops at the border. Build the universe of target companies across the Gulf and beyond, tier it against the brief, and see on the map where the executives you have found sit.',
      },
      {
        title: 'Packages the way the Gulf pays them',
        body: 'Record the base band monthly or annually in dirhams or any other currency, with bonus, long-term incentive and allowances such as housing, car and schooling. The report compares every mapped executive against it.',
      },
      {
        title: 'Emiratisation in the brief',
        body: 'When a role carries an Emiratisation goal, the report’s diversity chapter shows the nationality mix of the market you have mapped and a nationality feasibility check, from what your team has recorded.',
      },
      sharedEvidence,
      {
        title: 'Search firm or in-house team',
        body: 'A search-firm workspace says Client and Client contact; an in-house workspace says Business unit and Hiring manager. The method underneath is the same.',
      },
      {
        title: 'A UAE company, data in the EU',
        body: 'Uncava is operated by a company registered in the United Arab Emirates. The service and its data are hosted in the European Union.',
      },
    ],
  },
  cta: {
    title: 'Bring a live UAE mandate',
    body: 'We’ll build its brief and map its market with you, in the call.',
  },
  questions: [
    {
      question: 'Does Uncava work for search firms in Dubai and Abu Dhabi?',
      answer:
        'Yes. Uncava runs in the browser, so a team in Dubai, Abu Dhabi or anywhere else signs in to its own invitation-only workspace. Search firms and in-house talent teams use the same method.',
    },
    {
      question: 'Can we record packages in dirhams?',
      answer:
        'Yes. Each workspace has a default currency, and every brief’s base band can be set in the currency the role pays in. Packages in other currencies are counted in the report, never converted.',
    },
    {
      question: 'How does Uncava handle nationality?',
      answer:
        'Only your team records it. The report shows the nationality mix and a feasibility check from what is on file, and the AI assistant never sees nationality, gender, pay or contact details.',
    },
    { question: 'Where is our data hosted?', answer: hostingAnswer },
    buyerQuestions.aiDecides,
  ],
};

export const saudiArabiaMarket: GulfMarket = {
  page: staticPages.executiveSearchSaudiArabia,
  breadcrumb: 'Saudi Arabia',
  hero: {
    eyebrow: 'Executive search software · Saudi Arabia',
    title: 'Executive search software',
    muted: 'for Saudi Arabia.',
    intro:
      'Uncava gives search firms and in-house talent teams in Riyadh, Jeddah, the Eastern Province and beyond one workspace for the whole search: the brief, the market map, the people, the assessment and the shortlist report.',
  },
  context: {
    title: 'Built for how senior hiring works in the Kingdom.',
    muted: 'From brief to shortlist.',
    intro:
      'Vision 2030 has opened leadership roles in sectors that are still taking shape, where there is often no obvious list of who to call. These are the parts of the work Uncava is built to carry.',
    points: [
      {
        title: 'Find the companies before the people',
        body: 'Drop in the job description and the brief fills itself. Ask the assistant for, say, the leading consumer goods companies in Saudi Arabia; it suggests and tiers them against the brief, with its reasons.',
      },
      {
        title: 'Saudization in the brief',
        body: 'When a role carries a Saudization goal, the report’s diversity chapter shows the nationality mix of the market you have mapped and a nationality feasibility check, from what your team has recorded.',
      },
      {
        title: 'Look beyond the Kingdom',
        body: 'Candidates for Saudi leadership roles often sit elsewhere in the Gulf or abroad. Build one universe across borders and see on the map where every executive you have found is based.',
      },
      {
        title: 'Packages the way the Kingdom pays them',
        body: 'Record the base band in riyals or any other currency, monthly or annually, with bonus, long-term incentive and allowances such as housing, car and schooling, and see the total target package.',
      },
      sharedEvidence,
      {
        title: 'Data hosted in the EU',
        body: 'The service and its data are hosted in the European Union, and AI only ever sees masked names: the assistant never reads contact details, pay, notes, nationality or gender.',
      },
    ],
  },
  cta: {
    title: 'Bring a live Saudi mandate',
    body: 'We’ll build its brief and map its market with you, in the call.',
  },
  questions: [
    {
      question: 'Does Uncava work for teams in Riyadh and Jeddah?',
      answer:
        'Yes. Uncava runs in the browser, so a team in Riyadh, Jeddah or anywhere else signs in to its own invitation-only workspace. Search firms and in-house talent teams use the same method.',
    },
    {
      question: 'Can we record packages in riyals?',
      answer:
        'Yes. Each workspace has a default currency, and every brief’s base band can be set in the currency the role pays in. Packages in other currencies are counted in the report, never converted.',
    },
    {
      question: 'How does Uncava help with Saudization goals?',
      answer:
        'The diversity chapter of the position report shows the nationality mix of the executives you have mapped and a nationality feasibility check, counted only from what your team has recorded. It is evidence for the brief, not a compliance calculation.',
    },
    { question: 'Where is our data hosted?', answer: hostingAnswer },
    buyerQuestions.aiDecides,
  ],
};

export const gulfMarkets: readonly GulfMarket[] = [uaeMarket, saudiArabiaMarket];
