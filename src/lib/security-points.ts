import type { FrequentlyAskedQuestion } from './seo/jsonld';

export type SecurityIcon = 'grid' | 'mail' | 'eye' | 'shield-minus';

export interface SecurityPoint {
  readonly icon: SecurityIcon;
  readonly title: string;
  readonly body: string;
  readonly shortBody: string;
}

export const securityPoints: readonly SecurityPoint[] = [
  {
    icon: 'grid',
    title: 'Isolated workspaces',
    body: 'Every read is scoped to your firm’s workspace on the server. Another firm’s data is never one bad link away.',
    shortBody: 'Every read is scoped to your firm on the server.',
  },
  {
    icon: 'mail',
    title: 'Invitation-only',
    body: 'No one joins a workspace by signing up with the right email domain. Every member arrives by invitation.',
    shortBody: 'Every member arrives by invitation.',
  },
  {
    icon: 'eye',
    title: 'Read-only client seats',
    body: 'Clients see only the mandates they’re attached to. Access is checked on every request, not remembered.',
    shortBody: 'Clients see their own mandates and edit nothing.',
  },
  {
    icon: 'shield-minus',
    title: 'Names stay out of the model',
    body: 'Client names and contact details are pseudonymised before text reaches an AI model. Spreadsheet mapping sees headers, never the cells.',
    shortBody: 'Client names pseudonymised; AI never sees spreadsheet cells.',
  },
];

/** The questions /security answers on the page and in its FAQPage markup. */
export const securityQuestions: readonly FrequentlyAskedQuestion[] = [
  {
    question: 'Can another firm see our data?',
    answer:
      'No. Every read is scoped to your firm’s workspace on the server, and nobody joins a workspace without an invitation.',
  },
  {
    question: 'What can a client representative see?',
    answer:
      'Only the mandates they are attached to, and only to read. Their access is checked on every request rather than remembered.',
  },
  {
    question: 'Is candidate data sent to AI when we import a spreadsheet?',
    answer:
      'No. When AI helps map a spreadsheet it sees column headers and the shape of their values, never the names, salaries or notes in the cells. A file whose headers Uncava already knows is mapped with no AI step at all.',
  },
  {
    question: 'Is a position description sent to AI?',
    answer:
      'Yes, when you choose Read from document. Client names and contact details are pseudonymised first, compensation is never read, and nothing is written until you accept each proposal.',
  },
  {
    question: 'Can someone approach an off-limits company by mistake?',
    answer:
      'Not from Uncava. A company on a mandate’s off-limits list is dropped from every filtered search, from the count and from every bulk add, and there is no setting that shows it anyway.',
  },
  {
    question: 'Does Uncava’s AI file anything on its own?',
    answer:
      'No. The assistant and the AI assessment suggest; a consultant chooses what is filed and at which stage. AI output is marked in purple, with its sources or the sentence it came from.',
  },
  {
    question: 'What does an AI candidate assessment read?',
    answer:
      'The executive’s profile, the team’s notes and documents, and the transcripts of calls the team recorded, with contact details removed. It is never given compensation. It runs only when a consultant asks and the workspace has AI assessments switched on, and the consultant edits and submits it.',
  },
  {
    question: 'I’m an executive. How do I find out what a firm using Uncava holds on me?',
    answer:
      'Email the privacy address in our privacy policy with your name and LinkedIn profile address. We find each firm whose workspace holds you and pass your request on, and each answers you within one month. You can also ask not to be contacted or to be deleted.',
  },
  {
    question: 'How is AI kept in bounds?',
    answer:
      'Every AI call runs behind prompt-injection guards and a per-user budget, and client names and contact details are masked before text reaches the model.',
  },
];
