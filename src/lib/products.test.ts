import assert from 'node:assert/strict';
import test from 'node:test';

import { getLocalizedContent, getProductUrl, sortProducts, type Product } from './products.ts';
import type { ProductData } from '../content/products.schema.ts';
import type { ProductStatus } from './product-status.ts';
import {
  PRODUCT_STATUS_RANK,
  PRODUCT_STATUS_TONE,
  PRODUCT_STATUS_TONES,
  PRODUCT_STATUSES,
  isReleased,
} from './product-status.ts';

function makeProduct(id: string, status: ProductStatus, url?: string): Product {
  const content = {
    en: {
      name: `Zoldoria ${id}`,
      shortDescription: 'Short.',
      fullDescription: 'Full.',
      features: ['A'],
    },
    fa: {
      name: `Zoldoria ${id}`,
      shortDescription: 'کوتاه.',
      fullDescription: 'کامل.',
      features: ['الف'],
    },
  };
  const data: ProductData = { id, status, category: 'image', content, ...(url ? { url } : {}) };
  return { id, data };
}

test('the four lifecycle statuses exist and only "available" counts as released', () => {
  assert.deepEqual(
    [...PRODUCT_STATUSES],
    ['coming-soon', 'in-development', 'available', 'discontinued'],
  );
  for (const status of PRODUCT_STATUSES) {
    assert.equal(isReleased(status), status === 'available');
  }
});

test('status rank orders released products first and discontinued last', () => {
  assert.ok(PRODUCT_STATUS_RANK.available < PRODUCT_STATUS_RANK['in-development']);
  assert.ok(PRODUCT_STATUS_RANK['in-development'] < PRODUCT_STATUS_RANK['coming-soon']);
  assert.ok(PRODUCT_STATUS_RANK['coming-soon'] < PRODUCT_STATUS_RANK.discontinued);
});

test('sortProducts follows status rank, then name', () => {
  const sorted = sortProducts([
    makeProduct('zeta', 'discontinued'),
    makeProduct('beta', 'available', 'https://example.com'),
    makeProduct('alpha', 'coming-soon'),
    makeProduct('gamma', 'available', 'https://example.com'),
  ]);
  assert.deepEqual(
    sorted.map((p) => p.id),
    ['beta', 'gamma', 'alpha', 'zeta'],
  );
});

test('unreleased products never expose a product URL', () => {
  const url = 'https://image-tools.example.com/';
  assert.equal(getProductUrl(makeProduct('a', 'available', url)), url);
  assert.equal(getProductUrl(makeProduct('b', 'available')), undefined);
  for (const status of ['coming-soon', 'in-development', 'discontinued'] as const) {
    assert.equal(getProductUrl(makeProduct('c', status, url)), undefined, status);
  }
});

test('localized content is returned per locale with fallback to the default locale', () => {
  const product = makeProduct('x', 'coming-soon');
  assert.equal(getLocalizedContent(product.data.content, 'en').content.fullDescription, 'Full.');
  assert.equal(getLocalizedContent(product.data.content, 'fa').fallbackFrom, undefined);
  assert.equal(getLocalizedContent(product.data.content, 'fa').content.shortDescription, 'کوتاه.');

  const partial = { en: product.data.content.en };
  const fallback = getLocalizedContent(partial, 'fa');
  assert.equal(fallback.fallbackFrom, 'en');
  assert.equal(fallback.content.fullDescription, 'Full.');

  assert.throws(() => getLocalizedContent({}, 'fa'), /No product content/);
});

test('every lifecycle status maps to a defined badge tone that never repeats a meaning', () => {
  for (const status of PRODUCT_STATUSES) {
    assert.ok(PRODUCT_STATUS_TONES.includes(PRODUCT_STATUS_TONE[status]), `${status} has no tone`);
  }
  // Released and discontinued must never look alike: one is an achievement, the other neutral.
  assert.notEqual(PRODUCT_STATUS_TONE.available, PRODUCT_STATUS_TONE.discontinued);
  assert.equal(PRODUCT_STATUS_TONE.available, 'success');
  assert.equal(PRODUCT_STATUS_TONE.discontinued, 'neutral');
});
