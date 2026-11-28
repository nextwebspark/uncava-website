import {
  allAllowed,
  CONSENT_CATEGORIES,
  CONSENT_STORAGE_KEY,
  choicesOf,
  createRecord,
  NOTHING_ALLOWED,
  parseRecord,
  providersFromEnv,
  resolveConsent,
  withdrawnCategories,
  type ConsentChoices,
} from '~/lib/consent';
import { removeTagCookies, startAllowedTags } from './tracking-tags';

const providers = providersFromEnv(import.meta.env);
const banner = document.querySelector<HTMLElement>('[data-consent-banner]');
const dialog = document.querySelector<HTMLDialogElement>('[data-consent-dialog]');

function readStored(): string | null {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function store(choices: ConsentChoices): void {
  try {
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify(createRecord(choices, providers, new Date())),
    );
  } catch {
    // Storage blocked: the choice applies to this page and the banner asks again on the next.
  }
}

function globalPrivacyControl(): boolean {
  return (
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  );
}

const confirmations = {
  accept: 'You’ve accepted optional cookies.',
  reject: 'You’ve rejected optional cookies.',
  save: 'Your cookie settings are saved.',
} as const;

type Decision = keyof typeof confirmations;

function start(bannerElement: HTMLElement, dialogElement: HTMLDialogElement): void {
  const state = resolveConsent(
    parseRecord(readStored(), providers, new Date()),
    globalPrivacyControl(),
  );
  let applied = choicesOf(state);
  startAllowedTags(providers, applied);

  const question = bannerElement.querySelector<HTMLElement>('[data-consent-question]');
  const confirmation = bannerElement.querySelector<HTMLElement>('[data-consent-confirmation]');
  const confirmationText = bannerElement.querySelector<HTMLElement>(
    '[data-consent-confirmation-text]',
  );
  const toggles = [...dialogElement.querySelectorAll<HTMLInputElement>('[data-consent-category]')];

  if (state.kind === 'ask') bannerElement.hidden = false;
  if (state.kind === 'refused-by-browser') {
    for (const note of dialogElement.querySelectorAll<HTMLElement>('[data-consent-gpc]')) {
      note.hidden = false;
    }
  }

  function chosenInDialog(): ConsentChoices {
    const choices = { ...NOTHING_ALLOWED };
    for (const toggle of toggles) {
      const category = CONSENT_CATEGORIES.find(
        (name) => name === toggle.dataset['consentCategory'],
      );
      if (category) choices[category] = toggle.checked;
    }
    return choices;
  }

  function decide(decision: Decision, choices: ConsentChoices): void {
    store(choices);
    const withdrawn = withdrawnCategories(applied, choices);
    if (withdrawn.length > 0) {
      removeTagCookies(providers.filter((provider) => withdrawn.includes(provider.category)));
      location.reload();
      return;
    }
    applied = choices;
    startAllowedTags(providers, applied);
    if (dialogElement.open) dialogElement.close();
    if (!bannerElement.hidden && question && confirmation && confirmationText) {
      question.hidden = true;
      confirmation.hidden = false;
      confirmationText.textContent = confirmations[decision];
      confirmationText.focus();
    }
  }

  function openSettings(): void {
    for (const toggle of toggles) {
      const category = CONSENT_CATEGORIES.find(
        (name) => name === toggle.dataset['consentCategory'],
      );
      toggle.checked = category ? applied[category] : false;
    }
    dialogElement.showModal();
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-consent-open]')) {
    button.hidden = false;
    button.addEventListener('click', openSettings);
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const action = target?.closest<HTMLElement>('[data-consent-action]')?.dataset['consentAction'];
    if (action === 'accept') decide('accept', allAllowed());
    else if (action === 'reject') decide('reject', NOTHING_ALLOWED);
    else if (action === 'save') decide('save', chosenInDialog());
    else if (action === 'close') dialogElement.close();
    else if (action === 'hide') bannerElement.hidden = true;
  });
}

if (banner && dialog && providers.length > 0) start(banner, dialog);
