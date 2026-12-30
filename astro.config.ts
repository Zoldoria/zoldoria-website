import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { DEFAULT_LOCALE, LOCALES, LOCALE_META } from './src/i18n/config.ts';
import { SITE } from './src/config/site.ts';

/**
 * Static site deployed as a GitHub Pages *project site*.
 *
 * - `site` is the GitHub Pages origin; `base` is the repository path segment.
 * - Every URL is prefixed with `base`, so internal links must never be written as
 *   root-relative paths. Use `localizePath()` / `assetUrl()` instead of hand-joining
 *   `import.meta.env.BASE_URL` (Astro exposes it without a trailing slash).
 * - `site` and `base` must stay in sync with the Pages URL in `src/config/site.ts`.
 */
export default defineConfig({
  site: SITE.url,
  base: SITE.base,
  output: 'static',
  i18n: {
    locales: [...LOCALES],
    defaultLocale: DEFAULT_LOCALE,
    routing: {
      // Every language, including the default, lives under its own prefix (`/en/`, `/fa/`).
      // The root `/` is handled explicitly by `src/pages/index.astro`, which redirects to
      // the default locale, so Astro's own redirect route is not enabled here.
      prefixDefaultLocale: true,
    },
  },
  integrations: [
    sitemap({
      // The site root only redirects to the default locale; keep it out of the sitemap.
      filter: (page) => page !== SITE.homepage,
      // Emit `xhtml:link` hreflang alternates so search engines connect translations.
      i18n: {
        defaultLocale: DEFAULT_LOCALE,
        locales: Object.fromEntries(LOCALES.map((code) => [code, LOCALE_META[code].htmlLang])),
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
