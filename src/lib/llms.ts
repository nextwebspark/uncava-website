import type { FaqEntry } from './faq';
import { absoluteUrl } from './seo/url';

export interface MarkdownPage {
  readonly title: string;
  readonly description: string;
  /** The HTML page's path, e.g. `/docs/getting-started/introduction`. */
  readonly path: string;
  readonly body: string;
  readonly updated?: Date | undefined;
}

/** Every page with a Markdown copy serves it at its own path plus `.md` (the llms.txt convention). */
export function markdownPathFor(pagePath: string): string {
  return `${pagePath.replace(/\/+$/, '')}.md`;
}

/** Site-relative links would resolve against the `.md` file, so they are written in full. */
export function absolutizeLinks(markdown: string): string {
  return markdown.replace(/\]\((\/[^)\s]*)\)/g, (_, path: string) => `](${absoluteUrl(path)})`);
}

/**
 * A screenshot's relative path and a walkthrough's player would be broken or noise in a plain-text
 * copy, so each becomes the sentence a screen reader is given for it.
 */
export function describeScreens(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\(\.[^)\s]*\)/g, (_, alt: string) => `[Screen: ${alt}]`)
    .replace(
      /<(figure|video)\b[\s\S]*?\baria-label="([^"]*)"[\s\S]*?<\/\1>/g,
      (_, _tag: string, label: string) => `[Walkthrough: ${label}]`,
    );
}

export function renderMarkdownPage(page: MarkdownPage): string {
  return [
    `# ${page.title}`,
    '',
    `> ${page.description}`,
    '',
    `Source: ${absoluteUrl(page.path)}`,
    ...(page.updated ? [`Last updated: ${page.updated.toISOString().slice(0, 10)}`] : []),
    '',
    absolutizeLinks(describeScreens(page.body.trim())),
    '',
  ].join('\n');
}

export function linkLine(title: string, url: string, description: string): string {
  return description ? `- [${title}](${url}): ${description}` : `- [${title}](${url})`;
}

export function questionsSection(heading: string, questions: readonly FaqEntry[]): string[] {
  return [
    `## ${heading}`,
    '',
    ...questions.flatMap(({ question, answer }) => [`### ${question}`, '', answer, '']),
  ];
}

export interface LinkedPage {
  readonly title: string;
  readonly path: string;
  readonly description: string;
}

export interface LlmsInput {
  readonly name: string;
  readonly description: string;
  readonly appUrl: string;
  readonly contacts: readonly { readonly purpose: string; readonly email: string }[];
  readonly pages: readonly LinkedPage[];
  readonly docs: readonly MarkdownPage[];
  readonly posts: readonly MarkdownPage[];
}

function preamble(input: LlmsInput): string[] {
  return [
    `# ${input.name}`,
    '',
    `> ${input.description}`,
    '',
    `The application lives at ${input.appUrl}; sign-in is by invitation to a workspace. This site is the public website${input.posts.length ? ', blog' : ''} and documentation. Docs pages${input.posts.length ? ' and blog posts' : ''} are also served as Markdown at the page URL plus \`.md\`.`,
    '',
    ...input.contacts.map(({ purpose, email }) => `- ${purpose}: ${email}`),
    '',
  ];
}

/** `/llms.txt` (llmstxt.org): what the site is and where its pages are, for an assistant to choose from. */
export function renderLlmsIndex(input: LlmsInput): string {
  const markdownLink = (page: MarkdownPage) =>
    linkLine(page.title, absoluteUrl(markdownPathFor(page.path)), page.description);
  return [
    ...preamble(input),
    '## Pages',
    '',
    ...input.pages.map((page) => linkLine(page.title, absoluteUrl(page.path), page.description)),
    '',
    '## Docs',
    '',
    ...input.docs.map(markdownLink),
    '',
    ...(input.posts.length ? ['## Blog', '', ...input.posts.map(markdownLink), ''] : []),
    '## Optional',
    '',
    linkLine(
      'Full text',
      absoluteUrl('/llms-full.txt'),
      'every docs page, the product and security FAQs, in one file',
    ),
    '',
  ].join('\n');
}

export interface LlmsFullInput extends LlmsInput {
  readonly sections: readonly (readonly string[])[];
}

/** `/llms-full.txt`: the same preamble, then the full text, so one fetch answers most questions. */
export function renderLlmsFull(input: LlmsFullInput): string {
  const blocks = [
    preamble(input).join('\n'),
    ...input.sections.map((section) => section.join('\n')),
    ...[...input.docs, ...input.posts].map(renderMarkdownPage),
  ];
  return `${blocks.map((block) => block.trim()).join('\n\n---\n\n')}\n`;
}
