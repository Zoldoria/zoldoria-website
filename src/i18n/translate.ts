/**
 * Typed UI translations.
 *
 * `en.ts` defines the shape of the dictionary; `fa.ts` must match it exactly, so a missing
 * Persian string is a compile-time error rather than a blank label. At runtime the lookup
 * still falls back along `FALLBACK_LOCALES` (and finally to the key itself) so that a bad
 * key can never crash a build or render an empty label.
 */
import { FALLBACK_LOCALES, type Locale } from './config.ts';
import { dictionaries, type Dictionary } from './ui/index.ts';

type NestedStrings = { readonly [key: string]: string | NestedStrings };

/**
 * Dot-separated paths of every string in a nested dictionary, e.g. `'nav.home'`.
 * (Recurses through object members only; no intersection with an index signature, which
 * would widen `keyof` to `string`.)
 */
export type TranslationKeys<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends object
      ? `${K}.${TranslationKeys<T[K]>}`
      : never;
}[keyof T & string];

export type TranslationKey = TranslationKeys<Dictionary>;

export type TranslationParams = Readonly<Record<string, string | number>>;

/** English dictionary literal types (the canonical keys). */
export type { Dictionary };

function lookup(dictionary: NestedStrings, key: string): string | undefined {
  let node: string | NestedStrings | undefined = dictionary;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** Replaces `{name}` placeholders with their values. Unknown placeholders are left untouched. */
export function interpolate(template: string, params: TranslationParams = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/**
 * Resolves a translation for a locale, falling back to the configured fallback locales when
 * the key is missing. Returns the key itself only if no language provides it.
 */
export function translate(
  locale: Locale,
  key: TranslationKey,
  params: TranslationParams = {},
): string {
  const chain: readonly Locale[] = [locale, ...FALLBACK_LOCALES[locale]];
  for (const candidate of chain) {
    const value = lookup(dictionaries[candidate] as NestedStrings, key);
    if (value !== undefined) return interpolate(value, params);
  }
  return key;
}

/** Returns a `t(key, params?)` function bound to a locale. */
export function useTranslations(locale: Locale) {
  return (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
}

/** Formats an integer for a locale (`fa` produces Persian digits). */
export function formatCount(locale: Locale, count: number): string {
  return new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US').format(count);
}

/** Localized plural count; English distinguishes one/other, Persian does not. */
export function translateCount(
  locale: Locale,
  one: TranslationKey,
  other: TranslationKey,
  count: number,
): string {
  const key = count === 1 ? one : other;
  return translate(locale, key, { count: formatCount(locale, count) });
}
