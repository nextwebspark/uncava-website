import { site } from './site';

export interface StaticPageMeta {
  readonly path: string;
  readonly title: string;
  readonly ogTitle: string;
  readonly description: string;
  /** A short name for the OG card's label when the title is written for search results. */
  readonly section?: string;
  readonly noindex?: boolean;
}

/** Every hand-built page's search metadata in one place, so the OG image route can render them too. */
export const staticPages = {
  home: {
    path: '/',
    title: site.name,
    ogTitle: 'The operating system for executive search.',
    description: site.description,
  },
  forSearchFirms: {
    path: '/for-search-firms',
    title: 'Executive search software for search firms',
    section: 'For search firms',
    ogTitle: 'Deliver more searches with the same team.',
    description:
      'Executive search software for retained search firms in the UAE and Saudi Arabia: faster from brief to longlist, consistent quality, client-ready evidence.',
  },
  forInHouseTeams: {
    path: '/for-in-house-teams',
    title: 'Executive search software for in-house teams',
    section: 'For in-house teams',
    ogTitle: 'Run senior searches with search-firm rigour.',
    description:
      'Run C-suite and senior searches in-house with search-firm rigour: talent mapping, evidence-based assessment and shortlists hiring managers trust.',
  },
  about: {
    path: '/about',
    title: 'About us: executive search software for the Gulf',
    section: 'About',
    ogTitle: 'Built by practitioners of retained executive search.',
    description:
      'Uncava is executive search and talent mapping software, designed by retained search partners for search firms and in-house talent teams in the Gulf.',
  },
  pricing: {
    path: '/pricing',
    title: 'Executive search software pricing',
    section: 'Pricing',
    ogTitle: 'Pricing that fits how your team searches.',
    description:
      'Uncava pricing for executive search firms and in-house talent teams: what every workspace includes, and how to get a quote for your team.',
  },
  blog: {
    path: '/blog',
    title: 'Executive search & talent mapping blog',
    section: 'Blog',
    ogTitle: 'Field notes on executive search.',
    description:
      'Field notes on executive search and talent mapping in the Gulf: how research teams map markets, assess executives and keep clients close to the search.',
  },
  executiveSearchUae: {
    path: '/executive-search-software-uae',
    title: 'Executive search software for the UAE',
    section: 'UAE',
    ogTitle: 'Executive search software for the UAE.',
    description:
      'Executive search and talent mapping software for search firms and in-house teams in Dubai, Abu Dhabi and across the UAE: map the market, assess, shortlist.',
  },
  executiveSearchSaudiArabia: {
    path: '/executive-search-software-saudi-arabia',
    title: 'Executive search software for Saudi Arabia',
    section: 'Saudi Arabia',
    ogTitle: 'Executive search software for Saudi Arabia.',
    description:
      'Executive search and talent mapping software for search firms and in-house teams in Riyadh, Jeddah and across Saudi Arabia: map, assess and shortlist.',
  },
  contact: {
    path: '/contact',
    title: 'Book a demo or ask a question',
    ogTitle: 'See Uncava on one of your own roles.',
    description:
      'Book an Uncava demo on one of your live searches, or ask us anything. Tell us about your team and the role, and we will reply by email.',
  },
  contactThanks: {
    path: '/contact/thanks',
    title: 'Thanks, we have your message',
    ogTitle: 'Thanks, we have your message.',
    description:
      'Your message has reached the Uncava team. We will reply by email to the address you gave us; here is what happens next.',
    noindex: true,
  },
  contactError: {
    path: '/contact/error',
    title: 'Your message did not send',
    ogTitle: 'Your message did not send.',
    description:
      'Something stopped your message from reaching Uncava. Check the form and try again, or email support@uncava.com directly.',
    noindex: true,
  },
  security: {
    path: '/security',
    title: 'Security',
    ogTitle: 'Confidential by design.',
    description:
      'How Uncava keeps executive search confidential: isolated workspaces, invitation-only membership, read-only client seats, and names masked before AI.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy policy',
    ogTitle: 'Privacy policy',
    description:
      'How Uncava collects, uses and protects personal data on uncava.com and in the Uncava executive search application.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of service',
    ogTitle: 'Terms of service',
    description:
      'The terms that govern use of the uncava.com website and the Uncava executive search and talent mapping application.',
  },
  legal: {
    path: '/legal',
    title: 'Legal',
    ogTitle: 'Legal',
    description:
      'Every Uncava legal document in one place: privacy policy, terms of service, acceptable use, cookies, sub-processors and the data processing addendum.',
  },
  acceptableUse: {
    path: '/acceptable-use',
    title: 'Acceptable use policy',
    ogTitle: 'Acceptable use policy',
    description:
      'What Uncava may and may not be used for, including how executives are contacted through outreach and how do-not-contact requests are respected.',
  },
  cookies: {
    path: '/cookies',
    title: 'Cookie notice',
    ogTitle: 'Cookie notice',
    description:
      'The cookies and browser storage uncava.com and the Uncava application use, what each is for, how long it lasts, and how to change your choices.',
  },
  subprocessors: {
    path: '/subprocessors',
    title: 'Sub-processors',
    ogTitle: 'Sub-processors',
    description:
      'The third parties that process personal data on behalf of Uncava, what each one does, and where the data is processed.',
  },
  dpa: {
    path: '/dpa',
    title: 'Data processing addendum',
    ogTitle: 'Data processing addendum',
    description:
      'How Uncava processes personal data on behalf of search firms and hiring teams: roles, instructions, security, sub-processors, transfers and deletion.',
  },
  notFound: {
    path: '/404',
    title: 'Page not found',
    ogTitle: 'Page not found',
    description:
      'The page you were looking for does not exist or has moved. Find your way back to the Uncava product, docs and blog.',
    noindex: true,
  },
} as const satisfies Record<string, StaticPageMeta>;

export type StaticPageKey = keyof typeof staticPages;
