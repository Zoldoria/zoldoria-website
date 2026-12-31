import assert from 'node:assert/strict';
import test from 'node:test';

import {
  translate,
  useTranslations,
  interpolate,
  formatCount,
  translateCount,
} from './translate.ts';
import { dictionaries } from './ui/index.ts';
import type { TranslationKey } from './translate.ts';

test('translate resolves nested keys for each locale', () => {
  assert.equal(translate('en', 'nav.products'), 'Products');
  assert.equal(translate('fa', 'nav.products'), 'محصولات');
  assert.equal(
    translate('fa', 'home.principles.items.privacy.title'),
    'حریم خصوصی به‌صورت پیش‌فرض',
  );
});

test('useTranslations binds a locale', () => {
  const t = useTranslations('fa');
  assert.equal(t('status.available'), 'در دسترس');
});

test('interpolate replaces placeholders and leaves unknown ones alone', () => {
  assert.equal(interpolate('© {year} Zoldoria', { year: 2026 }), '© 2026 Zoldoria');
  assert.equal(interpolate('{count} products', { count: 3 }), '3 products');
  assert.equal(interpolate('{missing} stays'), '{missing} stays');
  assert.equal(
    translate('en', 'product.visit', { name: 'Zoldoria Image Tools' }),
    'Open Zoldoria Image Tools',
  );
});

test('a key missing in Persian falls back to English, and an unknown key returns itself', () => {
  const fa = dictionaries.fa as unknown as Record<string, Record<string, string>>;
  const original = fa.nav;
  assert.ok(original, 'fa.nav should exist');
  fa.nav = { ...original, home: undefined } as unknown as Record<string, string>;
  try {
    assert.equal(translate('fa', 'nav.home'), 'Home');
  } finally {
    fa.nav = original;
  }
  const bogus = 'nav.does-not-exist' as TranslationKey;
  assert.equal(translate('fa', bogus), bogus);
  assert.equal(translate('en', bogus), bogus);
});

test('counts are localized with Persian digits for Persian', () => {
  assert.equal(formatCount('en', 1234), '1,234');
  assert.equal(formatCount('fa', 3), '۳');
  assert.equal(translateCount('en', 'products.count.one', 'products.count.other', 1), '1 product');
  assert.equal(translateCount('en', 'products.count.one', 'products.count.other', 2), '2 products');
  assert.equal(translateCount('fa', 'products.count.one', 'products.count.other', 2), '۲ محصول');
});
