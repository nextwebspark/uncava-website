/**
 * Cookie consent for uncava.com: which optional tools the build is configured with, what a visitor
 * agreed to, and how long that answer holds. Pure, so the banner script, the cookie notice and the
 * post-build CSP audit all read the same facts.
 *
 * No tool is configured unless its ID is set at build time. With none, the site renders no banner,
 * no script and no "Cookie settings" control: there is nothing to consent to.
 */

export type ConsentCategory = 'analytics' | 'marketing';

export const CONSENT_CATEGORIES: readonly ConsentCategory[] = ['analytics', 'marketing'];

export const categoryCopy: Record<ConsentCategory, { title: string; purpose: string }> = {
  analytics: {
    title: 'Analytics',
    purpose: 'Count visits and the pages people read, so we can see what is useful.',
  },
  marketing: {
    title: 'Marketing',
    purpose: 'Measure which advertising campaigns bring people to the site.',
  },
};

export interface StoredItem {
  readonly name: string;
  readonly kind: 'Cookie' | 'Local storage';
  readonly purpose: string;
  readonly lasts: string;
}

export interface ProviderOrigins {
  readonly 'script-src': readonly string[];
  readonly 'connect-src': readonly string[];
  readonly 'img-src': readonly string[];
}

export const PROVIDER_IDS = ['google-analytics', 'linkedin-insight'] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export function isProviderId(value: unknown): value is ProviderId {
  return PROVIDER_IDS.some((id) => id === value);
}

/** Every origin a tag loads from or sends to. The post-build CSP audit requires each one. */
export const providerOrigins: Record<ProviderId, ProviderOrigins> = {
  'google-analytics': {
    'script-src': ['https://www.googletagmanager.com'],
    'connect-src': [
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
    ],
    'img-src': ['https://*.google-analytics.com', 'https://*.googletagmanager.com'],
  },
  'linkedin-insight': {
    'script-src': ['https://snap.licdn.com'],
    'connect-src': ['https://px.ads.linkedin.com'],
    'img-src': ['https://px.ads.linkedin.com'],
  },
};

export interface TrackingProvider {
  readonly id: ProviderId;
  readonly name: string;
  readonly company: string;
  readonly category: ConsentCategory;
  readonly description: string;
  /** The build-time ID: a GA4 measurement ID or a LinkedIn partner ID. */
  readonly tagId: string;
  readonly items: readonly StoredItem[];
  /** First-party cookies the tag sets on uncava.com, removed when consent is withdrawn. */
  readonly firstPartyCookie: (name: string) => boolean;
}

/** CNIL's recommended ceiling for an analytics cookie; GA's own default is two years. */
export const ANALYTICS_COOKIE_SECONDS = 13 * 30 * 24 * 60 * 60;

function googleAnalytics(tagId: string): TrackingProvider {
  const suffix = tagId.replace(/^G-/, '');
  return {
    id: 'google-analytics',
    name: 'Google Analytics',
    company: 'Google',
    category: 'analytics',
    description:
      'Counts visits, the pages read and where visitors came from. Google signals and advertising features are off.',
    tagId,
    items: [
      {
        name: '_ga',
        kind: 'Cookie',
        purpose: 'Tells one visitor from another.',
        lasts: '13 months',
      },
      {
        name: `_ga_${suffix}`,
        kind: 'Cookie',
        purpose: 'Keeps track of the current visit.',
        lasts: '13 months',
      },
    ],
    firstPartyCookie: (name) => name === '_ga' || name.startsWith('_ga_') || name === '_gid',
  };
}

function linkedInInsight(tagId: string): TrackingProvider {
  return {
    id: 'linkedin-insight',
    name: 'LinkedIn Insight Tag',
    company: 'LinkedIn',
    category: 'marketing',
    description:
      'Tells us which LinkedIn campaigns lead to visits and enquiries, and lets us show our LinkedIn ads to people who visited.',
    tagId,
    items: [
      {
        name: 'li_fat_id',
        kind: 'Cookie',
        purpose: 'Links a visit to the LinkedIn ad that was clicked.',
        lasts: '30 days',
      },
      {
        name: 'bcookie, lidc, UserMatchHistory, AnalyticsSyncHistory, li_sugr',
        kind: 'Cookie',
        purpose: 'Set by LinkedIn on its own domain to recognise the browser.',
        lasts: 'Up to 1 year',
      },
    ],
    firstPartyCookie: (name) => name === 'li_fat_id' || name === 'li_giant',
  };
}

export interface TrackingEnv {
  readonly PUBLIC_GA4_MEASUREMENT_ID?: string | undefined;
  readonly PUBLIC_LINKEDIN_PARTNER_ID?: string | undefined;
}

/** A malformed ID fails the build: a typo would otherwise ship a tag that silently records nothing. */
export function providersFromEnv(env: TrackingEnv): readonly TrackingProvider[] {
  const providers: TrackingProvider[] = [];
  const ga4 = env.PUBLIC_GA4_MEASUREMENT_ID?.trim();
  if (ga4) {
    if (!/^G-[A-Z0-9]{4,16}$/.test(ga4)) {
      throw new Error(
        `PUBLIC_GA4_MEASUREMENT_ID "${ga4}" is not a GA4 measurement ID (G-XXXXXXX).`,
      );
    }
    providers.push(googleAnalytics(ga4));
  }
  const linkedIn = env.PUBLIC_LINKEDIN_PARTNER_ID?.trim();
  if (linkedIn) {
    if (!/^\d{1,12}$/.test(linkedIn)) {
      throw new Error(`PUBLIC_LINKEDIN_PARTNER_ID "${linkedIn}" is not a LinkedIn partner ID.`);
    }
    providers.push(linkedInInsight(linkedIn));
  }
  return providers;
}

export function categoriesIn(providers: readonly TrackingProvider[]): readonly ConsentCategory[] {
  return CONSENT_CATEGORIES.filter((category) =>
    providers.some((provider) => provider.category === category),
  );
}

/** The site's own storage, the same with or without optional tools (the consent key only with). */
export const THEME_ITEM: StoredItem = {
  name: 'uncava-theme',
  kind: 'Local storage',
  purpose: 'Remembers light or dark, only after you switch it on the blog or docs.',
  lasts: 'Until you clear it',
};

export const CONSENT_STORAGE_KEY = 'uncava-consent';

export const CONSENT_ITEM: StoredItem = {
  name: CONSENT_STORAGE_KEY,
  kind: 'Local storage',
  purpose: 'Remembers your cookie choices, so we do not ask on every page.',
  lasts: '6 months',
};

/** CNIL asks sites to keep a choice, including a refusal, for about six months before asking again. */
export const CONSENT_MAX_AGE_DAYS = 182;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ConsentChoices = Record<ConsentCategory, boolean>;

export interface ConsentRecord {
  readonly choices: ConsentChoices;
  /** The tools the visitor was shown. A tool added later means asking again. */
  readonly providers: readonly ProviderId[];
  readonly decidedAt: string;
}

export const NOTHING_ALLOWED: ConsentChoices = { analytics: false, marketing: false };

export function allAllowed(): ConsentChoices {
  return { analytics: true, marketing: true };
}

export function createRecord(
  choices: ConsentChoices,
  providers: readonly TrackingProvider[],
  now: Date,
): ConsentRecord {
  return {
    choices: { analytics: choices.analytics, marketing: choices.marketing },
    providers: providers.map((provider) => provider.id),
    decidedAt: now.toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Anything unreadable, expired or older than the configured tools reads as "not asked yet". */
export function parseRecord(
  raw: string | null,
  providers: readonly TrackingProvider[],
  now: Date,
): ConsentRecord | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(value) || !isRecord(value['choices']) || !Array.isArray(value['providers'])) {
    return null;
  }
  const { choices, providers: seen, decidedAt } = value;
  if (typeof decidedAt !== 'string') return null;
  const decided = Date.parse(decidedAt);
  if (Number.isNaN(decided) || decided > now.getTime()) return null;
  if (now.getTime() - decided > CONSENT_MAX_AGE_DAYS * DAY_MS) return null;
  if (!providers.every((provider) => seen.includes(provider.id))) return null;
  return {
    choices: { analytics: choices['analytics'] === true, marketing: choices['marketing'] === true },
    providers: seen.filter(isProviderId),
    decidedAt,
  };
}

export type ConsentState =
  | { readonly kind: 'ask' }
  | { readonly kind: 'decided'; readonly choices: ConsentChoices }
  | { readonly kind: 'refused-by-browser' };

/**
 * A stored choice wins. Without one, Global Privacy Control counts as "Reject all" and the banner is
 * not shown; the visitor can still opt in from Cookie settings.
 */
export function resolveConsent(
  record: ConsentRecord | null,
  globalPrivacyControl: boolean,
): ConsentState {
  if (record) return { kind: 'decided', choices: record.choices };
  if (globalPrivacyControl) return { kind: 'refused-by-browser' };
  return { kind: 'ask' };
}

export function choicesOf(state: ConsentState): ConsentChoices {
  return state.kind === 'decided' ? state.choices : NOTHING_ALLOWED;
}

export function withdrawnCategories(
  before: ConsentChoices,
  after: ConsentChoices,
): readonly ConsentCategory[] {
  return CONSENT_CATEGORIES.filter((category) => before[category] && !after[category]);
}

type GoogleConsentValue = 'granted' | 'denied';

export interface GoogleConsentState {
  readonly analytics_storage: GoogleConsentValue;
  readonly ad_storage: GoogleConsentValue;
  readonly ad_user_data: GoogleConsentValue;
  readonly ad_personalization: GoogleConsentValue;
}

/** Google Consent Mode v2. The site runs no Google ads, so the ad signals stay denied regardless. */
export function googleConsentState(choices: ConsentChoices): GoogleConsentState {
  return {
    analytics_storage: choices.analytics ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  };
}

/** Every `domain=` a cookie for this host could have been set with, the bare host first. */
export function cookieDomains(hostname: string): readonly string[] {
  const labels = hostname.split('.');
  const domains = [''];
  for (let start = 0; start < labels.length - 1; start += 1) {
    const domain = labels.slice(start).join('.');
    domains.push(domain, `.${domain}`);
  }
  return domains;
}
