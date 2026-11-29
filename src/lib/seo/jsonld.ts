import { emails, site } from '../site';
import { absoluteUrl } from './url';

export type JsonLdNode = { readonly '@type': string } & Readonly<Record<string, unknown>>;

export interface JsonLdGraph {
  readonly '@context': 'https://schema.org';
  readonly '@graph': readonly JsonLdNode[];
}

const ORGANIZATION_ID = `${site.url}/#organization`;
const WEBSITE_ID = `${site.url}/#website`;

export function organization(): JsonLdNode {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: site.name,
    url: absoluteUrl('/'),
    legalName: site.legalName,
    logo: absoluteUrl('/apple-touch-icon.png'),
    email: emails.contact,
    ...(site.sameAs.length > 0 ? { sameAs: [...site.sameAs] } : {}),
    founder: {
      '@type': 'Person',
      name: site.founder.name,
      jobTitle: site.founder.role,
      sameAs: [site.founder.linkedIn],
    },
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'sales', email: emails.contact },
      { '@type': 'ContactPoint', contactType: 'customer support', email: emails.support },
      { '@type': 'ContactPoint', contactType: 'security', email: emails.security },
    ],
  };
}

export function webSite(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: site.name,
    url: absoluteUrl('/'),
    inLanguage: site.locale,
    publisher: { '@id': ORGANIZATION_ID },
  };
}

export function softwareApplication(input: {
  description: string;
  featureList?: readonly string[];
}): JsonLdNode {
  return {
    '@type': 'SoftwareApplication',
    name: site.name,
    url: site.appUrl,
    description: input.description,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'C-suite executive search, search strategy and talent mapping',
    operatingSystem: 'Web',
    ...(input.featureList && { featureList: [...input.featureList] }),
    publisher: { '@id': ORGANIZATION_ID },
  };
}

export interface BlogPostingInput {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly imagePath: string;
  readonly publishedAt: Date;
  readonly updatedAt?: Date | undefined;
  readonly authorName: string;
  readonly authorUrl?: string | undefined;
  readonly tags: readonly string[];
}

export function blogPosting(input: BlogPostingInput): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: input.title,
    description: input.description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(input.imagePath),
    datePublished: input.publishedAt.toISOString(),
    dateModified: (input.updatedAt ?? input.publishedAt).toISOString(),
    inLanguage: site.locale,
    keywords: input.tags.join(', '),
    author: {
      '@type': 'Person',
      name: input.authorName,
      ...(input.authorUrl ? { url: input.authorUrl } : {}),
    },
    publisher: { '@id': ORGANIZATION_ID },
    isPartOf: { '@id': WEBSITE_ID },
  };
}

export interface TechArticleInput {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly imagePath: string;
  readonly section: string;
  readonly updatedAt?: Date | undefined;
  readonly keywords: readonly string[];
}

/** A docs page: a how-to written for the people who use the product, not for developers. */
export function techArticle(input: TechArticleInput): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    headline: input.title,
    description: input.description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(input.imagePath),
    articleSection: input.section,
    ...(input.updatedAt ? { dateModified: input.updatedAt.toISOString() } : {}),
    ...(input.keywords.length > 0 ? { keywords: input.keywords.join(', ') } : {}),
    inLanguage: site.locale,
    about: { '@type': 'SoftwareApplication', name: site.name, url: site.appUrl },
    audience: {
      '@type': 'BusinessAudience',
      audienceType: 'Executive search consultants and researchers',
    },
    publisher: { '@id': ORGANIZATION_ID },
    isPartOf: { '@id': WEBSITE_ID },
  };
}

export interface BreadcrumbTrailItem {
  readonly name: string;
  readonly path: string;
}

export function breadcrumbList(trail: readonly BreadcrumbTrailItem[]): JsonLdNode {
  if (trail.length === 0) {
    throw new Error('A breadcrumb trail needs at least one item.');
  }
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export interface FrequentlyAskedQuestion {
  readonly question: string;
  readonly answer: string;
}

export function faqPage(questions: readonly FrequentlyAskedQuestion[]): JsonLdNode {
  if (questions.length === 0) {
    throw new Error('An FAQPage needs at least one question.');
  }
  return {
    '@type': 'FAQPage',
    mainEntity: questions.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export function graph(nodes: readonly JsonLdNode[]): JsonLdGraph {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/** Escapes `<` so a string inside the data can never close the surrounding `<script>` element. */
export function serializeJsonLd(value: JsonLdGraph): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
