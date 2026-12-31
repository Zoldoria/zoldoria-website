/**
 * Product lifecycle statuses and their display order.
 * Pure data shared by the content schema, the UI and tests (no `astro:*` imports).
 */
export const PRODUCT_STATUSES = [
  'coming-soon',
  'in-development',
  'available',
  'discontinued',
] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/**
 * Lower ranks are listed first: released products, then work in progress, then announced
 * products, and finally products that are no longer maintained.
 */
export const PRODUCT_STATUS_RANK: Readonly<Record<ProductStatus, number>> = {
  available: 0,
  'in-development': 1,
  'coming-soon': 2,
  discontinued: 3,
};

/** True when the product may be presented as usable by the public. */
export function isReleased(status: ProductStatus): boolean {
  return status === 'available';
}

/** Badge tones defined by the design system (`components/actions.md`, badge variants). */
export const PRODUCT_STATUS_TONES = ['accent', 'info', 'success', 'neutral'] as const;

export type StatusTone = (typeof PRODUCT_STATUS_TONES)[number];

/**
 * Visual tone of the lifecycle badge. The badge always shows the status word, so the tone
 * only reinforces it: announced products are a highlight (accent), work in progress is
 * informational, released products succeeded, discontinued ones are simply neutral.
 */
export const PRODUCT_STATUS_TONE: Readonly<Record<ProductStatus, StatusTone>> = {
  'coming-soon': 'accent',
  'in-development': 'info',
  available: 'success',
  discontinued: 'neutral',
};
