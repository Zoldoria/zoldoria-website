/**
 * Product content schema (validated with Zod through `astro/zod`).
 *
 * Products live in `src/content/products/<id>.json`; adding a product means adding one
 * file, no code changes. English and Persian content are both required so that every
 * product page exists in every language.
 */
import { z } from 'astro/zod';

import { LOCALES } from '../i18n/config.ts';
import { PRODUCT_STATUSES } from '../lib/product-status.ts';

/** Kebab-case identifier that is also the URL slug, e.g. `image-tools`. */
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
  message: 'Use lowercase letters, digits and single hyphens.',
});

const localizedContentSchema = z.object({
  /** Official product name (kept in Latin script in every locale). */
  name: z.string().min(1),
  /** One or two sentences, also used as the meta description (aim for under 160 characters). */
  shortDescription: z.string().min(1),
  /** Full description shown on the product page. */
  fullDescription: z.string().min(1),
  /** Feature list. For unreleased products this describes the planned scope. */
  features: z.array(z.string().min(1)).min(1),
});

export type LocalizedProductContent = z.infer<typeof localizedContentSchema>;

export const productSchema = z.object({
  /** Stable identifier; must equal the file name without extension. */
  id: slugSchema,
  /** Lowercase category identifier; labels come from the `category.*` UI translations. */
  category: slugSchema,
  /** Lifecycle status. Never implies a release date. */
  status: z.enum(PRODUCT_STATUSES),
  /** URL of the product itself. Only surfaced when `status` is `available`. */
  url: z.url().optional(),
  /** Optional illustration under `public/images/products/` (file name only). */
  image: z.string().min(1).optional(),
  /** Optional icon identifier reserved for the official design system's icon set. */
  icon: z.string().min(1).optional(),
  /** Localized content. Every supported locale is required. */
  content: z.record(z.enum(LOCALES), localizedContentSchema),
});

export type ProductData = z.infer<typeof productSchema>;
