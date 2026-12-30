/**
 * Site-wide constants that are not translated.
 * `url` and `base` are consumed by `astro.config.ts`; keep them in sync with the
 * GitHub Pages deployment URL of this repository.
 */
export const SITE = {
  /** Brand name used in titles and the header. */
  name: 'Zoldoria',
  /** GitHub Pages origin (no trailing slash). */
  url: 'https://zoldoria.github.io',
  /** Repository path segment; becomes the base path of every URL (leading slash, no trailing slash). */
  base: '/zoldoria-website',
  /** Canonical production URL of the deployed site. */
  get homepage(): string {
    return `${this.url}${this.base}/`;
  },
  /** Public GitHub organization. */
  githubOrganization: 'https://github.com/Zoldoria',
} as const;
