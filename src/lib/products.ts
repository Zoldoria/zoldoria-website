/**
 * Product helpers shared by pages and components. Pure functions only (no `astro:*` imports)
 * so they can be unit-tested with the Node test runner.
 */
import { FALLBACK_LOCALES, type Locale } from '../i18n/config.ts';
import type { LocalizedProductContent, ProductData } from '../content/products.schema.ts';
import { isReleased, PRODUCT_STATUS_RANK } from './product-status.ts';

/** Shape of a product entry as consumed by pages and components (matches `CollectionEntry<'products'>`). */
export interface Product {
  readonly id: string;
  readonly data: ProductData;
}

/**
 * Sorts products for listings: released products first, then in development, then announced,
 * then discontinued; ties are broken by the English name.
 */
export function sortProducts<T extends Product>(products: readonly T[]): T[] {
  return [...products].sort(
    (a, b) =>
      PRODUCT_STATUS_RANK[a.data.status] - PRODUCT_STATUS_RANK[b.data.status] ||
      a.data.content.en.name.localeCompare(b.data.content.en.name),
  );
}

/**
 * The product's own URL, but only once it has actually been released. Unreleased products
 * must never be presented as usable, so this returns `undefined` for every other status.
 */
export function getProductUrl(product: Product): string | undefined {
  return isReleased(product.data.status) ? product.data.url : undefined;
}

export interface LocalizedProduct {
  readonly content: LocalizedProductContent;
  /** Set when the product has no content for the requested locale and a fallback was used. */
  readonly fallbackFrom?: Locale;
}

/**
 * Content for a locale with graceful fallback along `FALLBACK_LOCALES`. The parameter is a
 * partial record on purpose: the reader stays correct even if a product ever lacks a locale.
 */
export function getLocalizedContent(
  content: Readonly<Partial<Record<Locale, LocalizedProductContent>>>,
  locale: Locale,
): LocalizedProduct {
  const own = content[locale];
  if (own) return { content: own };
  for (const fallback of FALLBACK_LOCALES[locale]) {
    const candidate = content[fallback];
    if (candidate) return { content: candidate, fallbackFrom: fallback };
  }
  throw new Error(`No product content found for locale "${locale}" and none of its fallbacks.`);
}
