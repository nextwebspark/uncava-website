import { describe, expect, it } from 'vitest';
import {
  CONSENT_MAX_AGE_DAYS,
  categoriesIn,
  cookieDomains,
  createRecord,
  googleConsentState,
  parseRecord,
  providerOrigins,
  providersFromEnv,
  resolveConsent,
  withdrawnCategories,
} from './consent';

const both = providersFromEnv({
  PUBLIC_GA4_MEASUREMENT_ID: 'G-ABC123XYZ',
  PUBLIC_LINKEDIN_PARTNER_ID: '1234567',
});
const analyticsOnly = providersFromEnv({ PUBLIC_GA4_MEASUREMENT_ID: 'G-ABC123XYZ' });
const now = new Date('2026-11-28T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

describe('providersFromEnv', () => {
  it('configures nothing without IDs, so the site asks for nothing', () => {
    expect(providersFromEnv({})).toEqual([]);
    expect(
      providersFromEnv({ PUBLIC_GA4_MEASUREMENT_ID: ' ', PUBLIC_LINKEDIN_PARTNER_ID: '' }),
    ).toEqual([]);
  });

  it('puts Google Analytics under analytics and LinkedIn under marketing', () => {
    expect(both.map((provider) => [provider.id, provider.category])).toEqual([
      ['google-analytics', 'analytics'],
      ['linkedin-insight', 'marketing'],
    ]);
    expect(categoriesIn(analyticsOnly)).toEqual(['analytics']);
  });

  it('names the GA4 visit cookie after the measurement ID', () => {
    expect(analyticsOnly[0]?.items.map((item) => item.name)).toContain('_ga_ABC123XYZ');
  });

  it('fails the build on a malformed ID', () => {
    expect(() => providersFromEnv({ PUBLIC_GA4_MEASUREMENT_ID: 'UA-1234-1' })).toThrow(/GA4/);
    expect(() => providersFromEnv({ PUBLIC_LINKEDIN_PARTNER_ID: 'abc' })).toThrow(/LinkedIn/);
  });

  it('declares only https origins for the CSP', () => {
    for (const origins of Object.values(providerOrigins)) {
      for (const origin of Object.values(origins).flat()) expect(origin).toMatch(/^https:\/\//);
    }
  });
});

describe('parseRecord', () => {
  const stored = (decidedAt: Date, providers = both) =>
    JSON.stringify(createRecord({ analytics: true, marketing: false }, providers, decidedAt));

  it('reads back a recent choice', () => {
    expect(parseRecord(stored(daysAgo(10)), both, now)?.choices).toEqual({
      analytics: true,
      marketing: false,
    });
  });

  it('asks again once the choice is six months old', () => {
    expect(parseRecord(stored(daysAgo(CONSENT_MAX_AGE_DAYS - 1)), both, now)).not.toBeNull();
    expect(parseRecord(stored(daysAgo(CONSENT_MAX_AGE_DAYS + 1)), both, now)).toBeNull();
  });

  it('asks again when a tool was added after the visitor chose', () => {
    expect(parseRecord(stored(daysAgo(1), analyticsOnly), both, now)).toBeNull();
    expect(parseRecord(stored(daysAgo(1), both), analyticsOnly, now)).not.toBeNull();
  });

  it('treats anything unreadable as not asked yet', () => {
    for (const raw of [
      null,
      '',
      '{',
      'null',
      '[]',
      '{"choices":{}}',
      stored(new Date('2030-01-01')),
    ]) {
      expect(parseRecord(raw, both, now)).toBeNull();
    }
  });

  it('only accepts an explicit true as consent', () => {
    const raw = JSON.stringify({
      choices: { analytics: 'yes', marketing: 1 },
      providers: ['google-analytics', 'linkedin-insight'],
      decidedAt: daysAgo(1).toISOString(),
    });
    expect(parseRecord(raw, both, now)?.choices).toEqual({ analytics: false, marketing: false });
  });
});

describe('resolveConsent', () => {
  const record = createRecord({ analytics: true, marketing: true }, both, now);

  it('asks a visitor who has not chosen', () => {
    expect(resolveConsent(null, false)).toEqual({ kind: 'ask' });
  });

  it('treats Global Privacy Control as a refusal without showing the banner', () => {
    expect(resolveConsent(null, true)).toEqual({ kind: 'refused-by-browser' });
  });

  it('lets an explicit choice in Cookie settings override Global Privacy Control', () => {
    expect(resolveConsent(record, true)).toEqual({ kind: 'decided', choices: record.choices });
  });
});

describe('withdrawnCategories', () => {
  it('lists only categories that went from allowed to refused', () => {
    expect(
      withdrawnCategories(
        { analytics: true, marketing: true },
        { analytics: false, marketing: true },
      ),
    ).toEqual(['analytics']);
    expect(
      withdrawnCategories(
        { analytics: false, marketing: false },
        { analytics: true, marketing: true },
      ),
    ).toEqual([]);
  });
});

describe('googleConsentState', () => {
  it('grants analytics storage only with analytics consent and never grants ad signals', () => {
    expect(googleConsentState({ analytics: true, marketing: true })).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    expect(googleConsentState({ analytics: false, marketing: true }).analytics_storage).toBe(
      'denied',
    );
  });
});

describe('cookieDomains', () => {
  it('covers the host and every parent domain a tag could have used', () => {
    expect(cookieDomains('www.uncava.com')).toEqual([
      '',
      'www.uncava.com',
      '.www.uncava.com',
      'uncava.com',
      '.uncava.com',
    ]);
    expect(cookieDomains('localhost')).toEqual(['']);
  });
});
