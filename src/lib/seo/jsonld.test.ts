import { describe, expect, it } from 'vitest';
import {
  blogPosting,
  breadcrumbList,
  faqPage,
  graph,
  organization,
  person,
  profilePage,
  serializeJsonLd,
  softwareApplication,
  techArticle,
  webSite,
} from './jsonld';

describe('organization and website', () => {
  it('link the website to its publisher by @id so the graph is one entity, not two', () => {
    const org = organization();
    const website = webSite();

    expect(website['publisher']).toEqual({ '@id': org['@id'] });
    expect(org['url']).toBe('https://uncava.com/');
  });

  it('name the company LinkedIn page and the founder as the same entity elsewhere', () => {
    const org = organization();

    expect(org['sameAs']).toEqual(['https://www.linkedin.com/company/uncava/']);
    expect(org['founder']).toMatchObject({
      '@type': 'Person',
      name: 'Hakan Alac',
      sameAs: ['https://www.linkedin.com/in/hakanalac/'],
    });
  });

  it('publish the real mailboxes as contact points', () => {
    const points = organization()['contactPoint'] as readonly { email: string }[];

    expect(points.map((point) => point.email)).toContain('support@uncava.com');
  });
});

describe('softwareApplication', () => {
  it('describes the web app at beta.uncava.com without inventing a price', () => {
    const app = softwareApplication({ description: 'Executive search workspace.' });

    expect(app['url']).toBe('https://beta.uncava.com');
    expect(app['operatingSystem']).toBe('Web');
    expect(app).not.toHaveProperty('offers');
    expect(app).not.toHaveProperty('aggregateRating');
  });

  it('names the markets it serves, as the organization does', () => {
    const app = softwareApplication({ description: 'Executive search workspace.' });

    expect(app['areaServed']).toEqual(organization()['areaServed']);
    expect(app['areaServed']).toEqual([
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Country', name: 'Saudi Arabia' },
    ]);
  });
});

describe('blogPosting', () => {
  const base = {
    title: 'How to map an executive market',
    description: 'A method.',
    path: '/blog/how-to-map/',
    imagePath: '/og/blog/how-to-map.png',
    publishedAt: new Date('2026-09-01T00:00:00Z'),
    author: {
      name: 'Hakan Alac',
      path: '/blog/author/hakan-alac',
      sameAs: ['https://www.linkedin.com/in/hakanalac/'],
    },
    tags: ['Market mapping', 'Research craft'],
  };

  it('falls back to the publish date when a post was never updated', () => {
    const post = blogPosting(base);

    expect(post['dateModified']).toBe('2026-09-01T00:00:00.000Z');
  });

  it('reports the update date when one is given', () => {
    const post = blogPosting({ ...base, updatedAt: new Date('2026-09-10T00:00:00Z') });

    expect(post['dateModified']).toBe('2026-09-10T00:00:00.000Z');
  });

  it('resolves every URL absolutely and without a trailing slash', () => {
    const post = blogPosting(base);

    expect(post['url']).toBe('https://uncava.com/blog/how-to-map');
    expect(post['image']).toBe('https://uncava.com/og/blog/how-to-map.png');
  });

  it('names its author as the same person their author page describes', () => {
    const post = blogPosting(base);
    const profile = profilePage({ ...base.author, path: '/blog/author/hakan-alac' });

    expect(post['author']).toEqual(profile['mainEntity']);
    expect(post['author']).toMatchObject({
      '@id': 'https://uncava.com/blog/author/hakan-alac#person',
      sameAs: ['https://www.linkedin.com/in/hakanalac/'],
    });
  });
});

describe('person', () => {
  it('claims no page, title or profiles the author does not have', () => {
    expect(person({ name: 'Uncava team' })).toEqual({ '@type': 'Person', name: 'Uncava team' });
  });
});

describe('breadcrumbList', () => {
  it('numbers positions from one in trail order', () => {
    const crumbs = breadcrumbList([
      { name: 'Blog', path: '/blog' },
      { name: 'Post', path: '/blog/post' },
    ]);

    expect(crumbs['itemListElement']).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Blog', item: 'https://uncava.com/blog' },
      { '@type': 'ListItem', position: 2, name: 'Post', item: 'https://uncava.com/blog/post' },
    ]);
  });

  it('refuses an empty trail', () => {
    expect(() => breadcrumbList([])).toThrow();
  });
});

describe('faqPage', () => {
  it('wraps each answer as an accepted Answer', () => {
    const faq = faqPage([{ question: 'Is AI shown names?', answer: 'No.' }]);

    expect(faq['mainEntity']).toEqual([
      {
        '@type': 'Question',
        name: 'Is AI shown names?',
        acceptedAnswer: { '@type': 'Answer', text: 'No.' },
      },
    ]);
  });

  it('refuses an empty question list', () => {
    expect(() => faqPage([])).toThrow();
  });
});

describe('serializeJsonLd', () => {
  it('cannot be broken out of by a closing script tag inside the data', () => {
    const json = serializeJsonLd(
      graph([{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }]),
    );

    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)['@graph'][0].name).toBe('</script><script>alert(1)</script>');
  });
});

describe('techArticle', () => {
  const input = {
    title: 'Create a position',
    description: 'Open a new position in Uncava.',
    path: '/docs/positions/create-a-position',
    imagePath: '/og/docs/positions/create-a-position.png',
    section: 'Positions',
    keywords: ['new search', 'mandate'],
  };

  it('dates a docs page by its last update and names what it is about', () => {
    const article = techArticle({ ...input, updatedAt: new Date('2026-11-29') });

    expect(article).toMatchObject({
      '@type': 'TechArticle',
      url: 'https://uncava.com/docs/positions/create-a-position',
      dateModified: '2026-11-29T00:00:00.000Z',
      keywords: 'new search, mandate',
      about: { '@type': 'SoftwareApplication', name: 'Uncava' },
    });
  });

  it('claims no date or keywords the page does not have', () => {
    const article = techArticle({ ...input, keywords: [] });

    expect(article).not.toHaveProperty('dateModified');
    expect(article).not.toHaveProperty('keywords');
  });
});
