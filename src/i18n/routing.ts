/**
 * Routing helpers shared by pages, the language switcher, metadata and tests.
 *
 * Every URL on the site is built here so that the GitHub Pages base path and the locale
 * prefix are never hardcoded in templates. All functions are pure and dependency-free.
 */
import { LOCALES, type Locale } from './config.ts';

/**
 * Identifies a page independently of locale and base path.
 * Pages pass their `RouteRef` to the layout so the language switcher and `hreflang`
 * links can point at the same page in every language that has it.
 */
export type RouteRef =
  | { readonly route: 'home' }
  | { readonly route: 'products' }
  | { readonly route: 'product'; readonly slug: string }
  | { readonly route: 'about' }
  | { readonly route: 'contact' };

export type RouteId = RouteRef['route'];

/** Fixed pages whose path may differ per language. Product slugs are shared by all locales. */
const FIXED_ROUTE_SEGMENTS: Readonly<Record<Locale, Record<Exclude<RouteId, 'product'>, string>>> =
  {
    en: { home: '', products: 'products', about: 'about', contact: 'contact' },
    fa: { home: '', products: 'products', about: 'about', contact: 'contact' },
  };

/** Path segments that identify the page, relative to the locale prefix (no empty segments). */
export function routeSegments(locale: Locale, ref: RouteRef): readonly string[] {
  if (ref.route === 'product') {
    const products = FIXED_ROUTE_SEGMENTS[locale].products;
    return [products, ref.slug];
  }
  const segment = FIXED_ROUTE_SEGMENTS[locale][ref.route];
  return segment ? [segment] : [];
}

/**
 * Normalizes a base path to the form Astro exposes as `import.meta.env.BASE_URL`:
 * `/zoldoria-website/` (or `/` when the site is served from the domain root).
 */
export function normalizeBase(base: string): string {
  const trimmed = base.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

/**
 * URL of a file under `public/`, e.g. `assetUrl('/zoldoria-website', 'favicon.svg')`
 * returns `/zoldoria-website/favicon.svg`. Never concatenate `BASE_URL` by hand: Astro
 * exposes it *without* a trailing slash, which silently produces broken paths.
 */
export function assetUrl(base: string, path: string): string {
  return `${normalizeBase(base)}${path.replace(/^\/+/, '')}`;
}

/**
 * Site-relative URL of a route in a locale, including the base path and a trailing slash.
 * Example: `localizePath('/zoldoria-website', 'en', { route: 'product', slug: 'image-tools' })`
 * returns `/zoldoria-website/en/products/image-tools/`.
 */
export function localizePath(base: string, locale: Locale, ref: RouteRef): string {
  const segments = routeSegments(locale, ref);
  const tail = segments.length > 0 ? `${segments.join('/')}/` : '';
  return `${normalizeBase(base)}${locale}/${tail}`;
}

/**
 * The same page in every locale that has it. Used for `hreflang` alternates and the
 * language switcher. `availableLocales` defaults to all locales; pages that exist in
 * only some languages pass the subset they were generated for.
 */
export function alternatePaths(
  base: string,
  ref: RouteRef,
  availableLocales: readonly Locale[] = LOCALES,
): ReadonlyArray<{ readonly locale: Locale; readonly path: string }> {
  return availableLocales.map((locale) => ({ locale, path: localizePath(base, locale, ref) }));
}

/** Converts a site-relative path such as `/zoldoria-website/en/` into an absolute URL. */
export function absoluteUrl(siteOrigin: string | URL, path: string): string {
  return new URL(path, siteOrigin).href;
}
