import {
  ANALYTICS_COOKIE_SECONDS,
  cookieDomains,
  googleConsentState,
  NOTHING_ALLOWED,
  type ConsentChoices,
  type ProviderId,
  type TrackingProvider,
} from '~/lib/consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    _linkedin_data_partner_ids?: string[];
    lintrk?: ((action: string, data: unknown) => void) & { q?: unknown[][] };
  }
}

const started = new Set<ProviderId>();

function appendScript(src: string): void {
  const script = document.createElement('script');
  script.src = src;
  script.async = true;
  document.head.append(script);
}

function startGoogleAnalytics(tagId: string, choices: ConsentChoices): void {
  const dataLayer = (window.dataLayer ??= []);
  window.gtag = function gtag() {
    // gtag.js reads the Arguments object itself; a rest-parameter array pushed instead is ignored.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  window.gtag('consent', 'default', {
    ...googleConsentState(NOTHING_ALLOWED),
    wait_for_update: 500,
  });
  window.gtag('consent', 'update', googleConsentState(choices));
  window.gtag('js', new Date());
  window.gtag('config', tagId, {
    cookie_expires: ANALYTICS_COOKIE_SECONDS,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`);
}

function startLinkedInInsight(tagId: string): void {
  window._linkedin_data_partner_ids = [...(window._linkedin_data_partner_ids ?? []), tagId];
  if (!window.lintrk) {
    const queue: unknown[][] = [];
    window.lintrk = Object.assign((action: string, data: unknown) => queue.push([action, data]), {
      q: queue,
    });
  }
  appendScript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
}

/** Starts each allowed tag once. Nothing here runs for a category the visitor has not allowed. */
export function startAllowedTags(
  providers: readonly TrackingProvider[],
  choices: ConsentChoices,
): void {
  for (const provider of providers) {
    if (!choices[provider.category] || started.has(provider.id)) continue;
    started.add(provider.id);
    if (provider.id === 'google-analytics') startGoogleAnalytics(provider.tagId, choices);
    else startLinkedInInsight(provider.tagId);
  }
}

/**
 * Removes the first-party cookies these tags set on uncava.com. A tag already running cannot be
 * unloaded, so the caller reloads the page afterwards; cookies on the vendor's own domain stay until
 * they expire or the visitor clears them.
 */
export function removeTagCookies(providers: readonly TrackingProvider[]): void {
  const names = document.cookie
    .split(';')
    .map((pair) => pair.split('=')[0]?.trim() ?? '')
    .filter((name) => providers.some((provider) => provider.firstPartyCookie(name)));
  for (const name of names) {
    for (const domain of cookieDomains(location.hostname)) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ''}`;
    }
  }
}
