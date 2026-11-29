import { describe, expect, it } from 'vitest';
import {
  absolutizeLinks,
  describeScreens,
  markdownPathFor,
  renderLlmsFull,
  renderLlmsIndex,
  renderMarkdownPage,
  type LlmsInput,
  type MarkdownPage,
} from './llms';

const doc: MarkdownPage = {
  title: 'Introduction',
  description: 'What Uncava is and the words it uses.',
  path: '/docs/getting-started/introduction',
  body: '\nNext, set up [your first mandate](/docs/getting-started/your-first-mandate).\n',
  updated: new Date('2026-09-14'),
};

const input: LlmsInput = {
  name: 'Uncava',
  description: 'The operating system for executive search.',
  appUrl: 'https://beta.uncava.com',
  contacts: [{ purpose: 'Customer support', email: 'support@uncava.com' }],
  pages: [{ title: 'Security', path: '/security', description: 'How Uncava keeps data safe.' }],
  docs: [doc],
  posts: [],
};

describe('markdownPathFor', () => {
  it('puts the Markdown copy at the page path plus .md', () => {
    expect(markdownPathFor('/docs/getting-started/introduction')).toBe(
      '/docs/getting-started/introduction.md',
    );
    expect(markdownPathFor('/blog/a-post/')).toBe('/blog/a-post.md');
  });
});

describe('describeScreens', () => {
  it('replaces a screenshot with its alt text and a walkthrough with its label', () => {
    const body = [
      '![The Strategy screen](../../../../assets/docs/companies/strategy.webp)',
      '<video controls aria-label="Filing companies from Strategy" poster="/docs-media/a.webp">',
      '  <source src="/docs-media/a.mp4" type="video/mp4" />',
      '</video>',
    ].join('\n');

    expect(describeScreens(body)).toBe(
      '[Screen: The Strategy screen]\n[Walkthrough: Filing companies from Strategy]',
    );
  });

  it('replaces a whole walkthrough figure, caption included, with its label', () => {
    const body = [
      'Before',
      '<figure class="walkthrough">',
      '  <video controls aria-label="Creating a position"><source src="/docs-media/a.mp4" /></video>',
      '  <figcaption>Walkthrough: creating a position.</figcaption>',
      '</figure>',
      'After',
    ].join('\n');

    expect(describeScreens(body)).toBe('Before\n[Walkthrough: Creating a position]\nAfter');
  });

  it('leaves remote images and ordinary links alone', () => {
    const body = '![Logo](https://uncava.com/logo.png) and [a link](/docs/x)';

    expect(describeScreens(body)).toBe(body);
  });
});

describe('absolutizeLinks', () => {
  it('writes site links in full and leaves off-site links alone', () => {
    expect(absolutizeLinks('[a](/docs/x) and [b](https://beta.uncava.com)')).toBe(
      '[a](https://uncava.com/docs/x) and [b](https://beta.uncava.com)',
    );
  });
});

describe('renderMarkdownPage', () => {
  it('leads with the title, summary, canonical source and date, then the body', () => {
    expect(renderMarkdownPage(doc)).toBe(
      [
        '# Introduction',
        '',
        '> What Uncava is and the words it uses.',
        '',
        'Source: https://uncava.com/docs/getting-started/introduction',
        'Last updated: 2026-09-14',
        '',
        'Next, set up [your first mandate](https://uncava.com/docs/getting-started/your-first-mandate).',
        '',
      ].join('\n'),
    );
  });
});

describe('renderLlmsIndex', () => {
  const index = renderLlmsIndex(input);

  it('follows the llms.txt shape: one h1, a summary blockquote, then link lists', () => {
    expect(index.startsWith('# Uncava\n\n> The operating system for executive search.\n')).toBe(
      true,
    );
    expect(index.match(/^# /gm)).toHaveLength(1);
  });

  it('links pages by URL and docs by their Markdown copy', () => {
    expect(index).toContain(
      '- [Security](https://uncava.com/security): How Uncava keeps data safe.',
    );
    expect(index).toContain(
      '- [Introduction](https://uncava.com/docs/getting-started/introduction.md): What Uncava is',
    );
  });

  it('points at the full text and omits an empty blog section', () => {
    expect(index).toContain('(https://uncava.com/llms-full.txt)');
    expect(index).not.toContain('## Blog');
  });
});

describe('renderLlmsFull', () => {
  it('carries the extra sections and every page in full', () => {
    const full = renderLlmsFull({ ...input, sections: [['## Security', '', 'Isolated.', '']] });

    expect(full).toContain('## Security\n\nIsolated.');
    expect(full).toContain('# Introduction');
    expect(full).toContain('https://uncava.com/docs/getting-started/your-first-mandate');
    expect(full.endsWith('\n---\n')).toBe(false);
  });
});
