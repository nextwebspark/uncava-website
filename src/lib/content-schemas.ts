import { z } from 'astro/zod';
import { BLOG_TAG_SLUGS } from './blog-tags';
import { DESCRIPTION_MAX, DESCRIPTION_MIN, TITLE_MAX } from './seo/meta';

/**
 * The frontmatter contracts for the blog and authors collections. `image` and the author reference
 * are injected so these schemas can be exercised in Vitest without Astro's virtual modules, and so
 * public/admin/config.yml can be tested against the same field list.
 */
export function blogSchema<TImage extends z.ZodType, TAuthor extends z.ZodType>(deps: {
  image: () => TImage;
  author: TAuthor;
}) {
  return z
    .object({
      title: z.string().trim().min(1).max(100),
      seoTitle: z.string().trim().min(1).max(TITLE_MAX).optional(),
      description: z.string().trim().min(DESCRIPTION_MIN).max(DESCRIPTION_MAX),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      author: deps.author,
      tags: z.array(z.enum(BLOG_TAG_SLUGS)).min(1),
      cover: deps.image(),
      coverAlt: z.string().trim().min(1).max(200),
      draft: z.boolean().default(false),
      canonical: z.url().optional(),
      inUncava: z
        .object({
          text: z.string().trim().min(1).max(240),
          href: z.string().startsWith('/'),
          label: z.string().trim().min(1).max(40),
        })
        .optional(),
    })
    .refine((post) => post.seoTitle !== undefined || post.title.length <= TITLE_MAX, {
      path: ['seoTitle'],
      message: `A title over ${TITLE_MAX} characters is cut off in search results; add a shorter search title.`,
    });
}

export function authorSchema<TImage extends z.ZodType>(deps: { image: () => TImage }) {
  return z.object({
    name: z.string().trim().min(1),
    role: z.string().trim().optional(),
    bio: z.string().trim().max(280).optional(),
    avatar: deps.image().optional(),
    url: z.url().optional(),
  });
}

export function legalSchema() {
  return z.object({
    lastUpdated: z.coerce.date(),
    reviewedByCounsel: z.boolean().default(false),
  });
}

/**
 * What a docs page adds to Starlight's own frontmatter: the search-result budget Starlight leaves
 * unchecked, and the other words a reader might search for, which the docs search indexes.
 */
export function docsExtensionSchema() {
  return z.object({
    description: z.string().trim().min(DESCRIPTION_MIN).max(DESCRIPTION_MAX),
    keywords: z.array(z.string().trim().min(2).max(40)).max(12).optional(),
  });
}
