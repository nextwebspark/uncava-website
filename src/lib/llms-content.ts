import { aiSafeguards } from './ai-safeguards';
import { homeFaq } from './faq';
import type { LinkedPage, LlmsInput } from './llms';
import { questionsSection } from './llms';
import type { MarkdownPage } from './llms';
import { staticPages } from './pages';
import { containsPlaceholder } from './placeholder';
import { securityPoints, securityQuestions } from './security-points';
import { emails, site } from './site';

const listedPages: readonly LinkedPage[] = [
  staticPages.forSearchFirms,
  staticPages.forInHouseTeams,
  staticPages.executiveSearchUae,
  staticPages.executiveSearchSaudiArabia,
  staticPages.about,
  staticPages.pricing,
  staticPages.security,
  staticPages.contact,
  staticPages.blog,
  staticPages.privacy,
  staticPages.terms,
  staticPages.subprocessors,
];

export function llmsInput(
  docs: readonly MarkdownPage[],
  posts: readonly MarkdownPage[],
): LlmsInput {
  return {
    name: site.name,
    description: site.description,
    appUrl: site.appUrl,
    contacts: [
      { purpose: 'Demos and sales', email: emails.contact },
      { purpose: 'Customer support', email: emails.support },
      { purpose: 'Security reports', email: emails.security },
      { purpose: 'Privacy and data requests', email: emails.privacy },
    ],
    pages: listedPages,
    docs,
    posts,
  };
}

/** Only what the site already says on its pages, and never an answer still waiting on a fact. */
export const llmsFullSections: readonly (readonly string[])[] = [
  questionsSection(
    'Questions buyers ask',
    homeFaq.filter((entry) => !containsPlaceholder(entry.answer)),
  ),
  [
    '## Security',
    '',
    ...securityPoints.map((point) => `- **${point.title}.** ${point.body}`),
    '',
    ...questionsSection('Security questions', securityQuestions).map((line) =>
      line.startsWith('#') ? `#${line}` : line,
    ),
  ],
  [
    '## How AI is used',
    '',
    ...aiSafeguards.map((safeguard) => `- **${safeguard.title}** ${safeguard.body}`),
    '',
    `Pricing is quoted per team rather than published: ask at ${site.url}/contact.`,
    '',
  ],
];
