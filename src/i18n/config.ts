/**
 * Locale configuration: the single source of truth for the languages the site supports.
 *
 * This module is intentionally dependency-free (no `astro:*` imports). It is loaded by
 * `astro.config.ts`, by Astro components, and by the Node test runner.
 */

/** All supported locales. The first entry is not special; see `DEFAULT_LOCALE`. */
export const LOCALES = ['en', 'fa'] as const;

export type Locale = (typeof LOCALES)[number];

/** English is the default language: the site root redirects to it and missing translations fall back to it. */
export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Asserts at runtime that a URL parameter is a supported locale. Use in `getStaticPaths` consumers. */
export function assertLocale(value: unknown): Locale {
  if (!isLocale(value)) {
    throw new Error(
      `Unsupported locale: "${String(value)}". Supported locales: ${LOCALES.join(', ')}.`,
    );
  }
  return value;
}

export type TextDirection = 'ltr' | 'rtl';

export interface LocaleMeta {
  /** BCP 47 tag used for the `lang` attribute, `hreflang` and the sitemap. */
  readonly htmlLang: string;
  /** Text direction for the `<html dir>` attribute. */
  readonly dir: TextDirection;
  /** Name of the language written in that language; shown in the language switcher. */
  readonly nativeName: string;
  /** Open Graph locale identifier (`og:locale`). */
  readonly openGraphLocale: string;
}

export const LOCALE_META: Readonly<Record<Locale, LocaleMeta>> = {
  en: {
    htmlLang: 'en',
    dir: 'ltr',
    nativeName: 'English',
    openGraphLocale: 'en_US',
  },
  fa: {
    htmlLang: 'fa',
    dir: 'rtl',
    nativeName: 'فارسی',
    openGraphLocale: 'fa_IR',
  },
};

/**
 * Where a locale falls back to when a translation is missing, in order of preference.
 * The default locale has nothing to fall back to.
 */
export const FALLBACK_LOCALES: Readonly<Record<Locale, readonly Locale[]>> = {
  en: [],
  fa: [DEFAULT_LOCALE],
};

/** Locales other than the given one. */
export function otherLocales(locale: Locale): readonly Locale[] {
  return LOCALES.filter((candidate) => candidate !== locale);
}
