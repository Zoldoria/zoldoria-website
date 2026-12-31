/**
 * Guards for the UI dictionaries themselves: every key resolves in every language, no string
 * is empty, and Persian text uses Persian letter forms (ی/ک, not Arabic ي/ك) — a common typo
 * that breaks search and font shaping.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { LOCALES } from '../config.ts';
import { translate, type TranslationKey, type TranslationKeys } from '../translate.ts';
import type { Dictionary } from './index.ts';
import { dictionaries } from './index.ts';

type NestedStrings = { readonly [key: string]: string | NestedStrings };

function leafPaths(node: NestedStrings, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [prefix ? `${prefix}.${key}` : key]
      : leafPaths(value, `${prefix}${prefix ? '.' : ''}${key}`),
  );
}

const KEYS = leafPaths(dictionaries.en as NestedStrings) as TranslationKeys<Dictionary>[];

test('the English dictionary has a non-empty string for every key', () => {
  assert.ok(KEYS.length > 40, `only ${KEYS.length} keys found`);
  for (const key of KEYS) {
    const value = translate('en', key as TranslationKey);
    assert.ok(value.trim().length > 0, `empty string for ${key}`);
  }
});

test('every locale provides every key (no fallback to English needed)', () => {
  for (const locale of LOCALES) {
    const leaves = leafPaths(dictionaries[locale] as NestedStrings);
    assert.deepEqual([...leaves].sort(), [...KEYS].sort(), `${locale} has different keys`);
    for (const key of KEYS) {
      const value = translate(locale, key as TranslationKey);
      assert.notEqual(value, key, `${locale} falls back for ${key}`);
    }
  }
});

test('Persian strings use Persian letter forms and avoid Arabic-only characters', () => {
  for (const key of KEYS) {
    const value = translate('fa', key as TranslationKey);
    assert.ok(!/[يك]/.test(value), `Arabic letter form in fa.${key}: ${value}`);
    // Latin brand names are allowed, but a string without any Persian text must be a pure
    // brand label identical to English — anything else would be an untranslated string.
    if (!/[\u0600-\u06FF]/.test(value)) {
      assert.equal(value, translate('en', key as TranslationKey), `untranslated fa.${key}`);
    }
  }
});

test('status and navigation labels are translated in both languages', () => {
  for (const key of ['nav.home', 'nav.products', 'nav.about', 'nav.contact'] as const) {
    assert.notEqual(translate('en', key), translate('fa', key));
  }
  assert.equal(translate('en', 'status.coming-soon'), 'Coming Soon');
  assert.equal(translate('fa', 'status.coming-soon'), 'به‌زودی');
});
