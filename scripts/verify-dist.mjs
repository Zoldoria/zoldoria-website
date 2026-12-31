#!/usr/bin/env node
/**
 * Verifies the production build output in `dist/` before it is deployed.
 *
 * Checks, per language: every expected route exists, `<html lang dir>` is correct, each page
 * has a title, description, canonical URL and `hreflang` alternates, and every internal link
 * or asset URL is prefixed with the GitHub Pages base path and resolves to a built file.
 * Also checks the root redirect, the 404 page, the sitemap and robots.txt, the first-paint theme
 * script and theme switch, bundled stylesheet assets, and that the output contains no reference
 * to a private repository or access token.
 *
 * Usage: `pnpm build && pnpm verify:dist` (also run in CI).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const problems = [];
const ok = (message) => console.log(`  ok   ${message}`);
const fail = (message) => problems.push(message);

function read(path) {
  return readFileSync(join(ROOT, path), 'utf8');
}

/** Extracts `key: 'value'` pairs from a TypeScript source (config files are tiny and flat). */
function readSiteConfig() {
  const source = read('src/config/site.ts');
  const url = /url:\s*'([^']+)'/.exec(source)?.[1];
  const base = /base:\s*'([^']+)'/.exec(source)?.[1];
  if (!url || !base) throw new Error('Could not read `url` / `base` from src/config/site.ts');
  return { url, base };
}

function readLocales() {
  const source = read('src/i18n/config.ts');
  const locales = [
    ...source.matchAll(/^\s*(\w+):\s*\{\s*htmlLang:\s*'[^']+',\s*dir:\s*'(\w+)'/gm),
  ].map(([, code, dir]) => ({ code, dir }));
  const defaultLocale = /DEFAULT_LOCALE:\s*Locale\s*=\s*'(\w+)'/.exec(source)?.[1];
  if (locales.length === 0 || !defaultLocale) {
    throw new Error('Could not read locales from src/i18n/config.ts');
  }
  return { locales, defaultLocale };
}

/** Resolves an absolute URL or site-relative path to a file in `dist/`, or null when unknown. */
function resolveDistFile(urlValue, site) {
  let path = urlValue;
  if (path.startsWith(`${site.url}${site.base}`)) {
    path = path.slice(site.url.length);
  } else if (/^https?:\/\//.test(path)) {
    return { external: true };
  }
  path = path.split('#')[0].split('?')[0];
  if (!path.startsWith(`${site.base}/`) && path !== site.base) {
    return { outsideBase: true, path };
  }
  const relativePath = path.slice(site.base.length).replace(/^\/+/, '');
  const candidates = [
    relativePath,
    `${relativePath}/index.html`,
    relativePath.replace(/\/$/, ''),
    relativePath.replace(/\/$/, '/index.html'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(join(DIST, candidate))) return { file: candidate };
  }
  return null;
}

if (!existsSync(DIST)) {
  console.error('dist/ not found. Run `pnpm build` first.');
  process.exit(1);
}

const site = readSiteConfig();
const { locales, defaultLocale } = readLocales();
const productSlugs = readdirSync(join(ROOT, 'src/content/products'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.replace(/\.json$/, ''));

const expectedPaths = [
  '',
  'products/',
  ...productSlugs.map((slug) => `products/${slug}/`),
  'about/',
  'contact/',
];

console.log(`Verifying dist/ for ${locales.length} locales under base "${site.base}"`);

for (const { code, dir } of locales) {
  for (const path of expectedPaths) {
    const file = `${code}/${path}index.html`;
    const distFile = join(DIST, file);
    const pageUrl = `${site.url}${site.base}/${code}/${path}`;
    if (!existsSync(distFile)) {
      fail(`missing page ${file}`);
      continue;
    }
    const html = readFileSync(distFile, 'utf8');

    const htmlTag = /<html\s+lang="([^"]*)"\s+dir="([^"]*)"/.exec(html);
    if (!htmlTag) fail(`${file}: <html> has no lang/dir attributes`);
    else if (htmlTag[1] !== code || htmlTag[2] !== dir) {
      fail(
        `${file}: expected lang="${code}" dir="${dir}", got lang="${htmlTag[1]}" dir="${htmlTag[2]}"`,
      );
    }

    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1]?.trim();
    if (!title) fail(`${file}: empty <title>`);
    const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1]?.trim();
    if (!description) fail(`${file}: empty meta description`);

    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
    if (canonical !== pageUrl) fail(`${file}: canonical is ${canonical}, expected ${pageUrl}`);

    const hreflangs = [
      ...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
    ];
    for (const { code: other } of locales) {
      const alternate = hreflangs.find(([, lang]) => lang === other);
      if (!alternate) fail(`${file}: missing hreflang="${other}"`);
      else if (alternate[2] !== `${site.url}${site.base}/${other}/${path}`) {
        fail(`${file}: hreflang="${other}" points to ${alternate[2]}`);
      }
    }
    if (!hreflangs.some(([, lang]) => lang === 'x-default'))
      fail(`${file}: missing hreflang="x-default"`);

    // Every internal link and asset must live under the base path and resolve to a file.
    for (const [, attr, value] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
      if (value.startsWith('#') || value.startsWith('mailto:')) continue;
      const resolved = resolveDistFile(value, site);
      if (!resolved) fail(`${file}: broken ${attr}="${value}"`);
      else if (resolved.outsideBase) fail(`${file}: ${attr}="${value}" is missing the base path`);
    }

    // Design-system theming: the theme is applied before the first paint (ahead of any stylesheet),
    // the switch exists with an accessible name, and the skip link targets the main landmark.
    const themeScript = html.indexOf("localStorage.getItem('zld-theme')");
    const firstStyle = html.search(/<link[^>]+rel="stylesheet"|<style/);
    if (themeScript < 0 || !html.includes('dataset.theme')) {
      fail(`${file}: first-paint theme script is missing`);
    } else if (firstStyle >= 0 && themeScript > firstStyle) {
      fail(`${file}: theme script runs after the stylesheet (flash of the wrong theme)`);
    }
    if (!/<button[^>]*data-theme-toggle[^>]*aria-label="[^"]+"/.test(html)) {
      fail(`${file}: theme switch is missing or has no accessible name`);
    }
    if (!html.includes('href="#main"') || !/<main[^>]*id="main"/.test(html)) {
      fail(`${file}: skip link or <main id="main"> is missing`);
    }
    for (const landmark of ['<header', '<nav', '<footer', '<main']) {
      if (!html.includes(landmark)) fail(`${file}: landmark ${landmark}> is missing`);
    }
    ok(`${file}  (lang=${code} dir=${dir})`);
  }
}

// Assets referenced from stylesheets (fonts) must be bundled under the base path.
const astroDir = join(DIST, '_astro');
let cssAssets = 0;
if (existsSync(astroDir)) {
  for (const name of readdirSync(astroDir).filter((entry) => entry.endsWith('.css'))) {
    const css = readFileSync(join(astroDir, name), 'utf8');
    for (const [, , value] of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
      if (value.startsWith('data:')) continue;
      const resolved = resolveDistFile(value, site);
      cssAssets += 1;
      if (!resolved) fail(`${name}: broken url(${value})`);
      else if (resolved.outsideBase) fail(`${name}: url(${value}) is missing the base path`);
    }
  }
}
if (cssAssets === 0) fail('no stylesheet assets (fonts) were bundled');
else ok(`${cssAssets} stylesheet asset references resolve under the base path`);

// The public output must never point at private repositories or carry access tokens.
const privatePattern =
  /zoldoria-design|zoldoria-hq|raw\.githubusercontent\.com|[?&]token=[A-Za-z0-9]/;
function scanForPrivateReferences(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) scanForPrivateReferences(path);
    else if (
      /\.(html|css|js|svg|txt|xml|json)$/.test(entry.name) &&
      privatePattern.test(readFileSync(path, 'utf8'))
    ) {
      fail(`${relative(DIST, path)} references a private repository or token`);
    }
  }
}
scanForPrivateReferences(DIST);
if (!problems.some((problem) => /private repository/.test(problem))) {
  ok('output contains no private repository references or access tokens');
}

// Root redirect page.
const rootHtml = readFileSync(join(DIST, 'index.html'), 'utf8');
const defaultHome = `${site.base}/${defaultLocale}/`;
if (!rootHtml.includes(`http-equiv="refresh"`) || !rootHtml.includes(`url=${defaultHome}`)) {
  fail(`index.html: expected a redirect to ${defaultHome}`);
} else {
  ok(`index.html redirects to ${defaultHome}`);
}

// 404 page.
const notFound = readFileSync(join(DIST, '404.html'), 'utf8');
if (!notFound.includes('name="robots" content="noindex"')) fail('404.html: missing noindex');
else if (!/[\u0600-\u06FF]/.test(notFound)) fail('404.html: Persian text missing');
else ok('404.html is bilingual and noindex');

// Sitemap.
const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
const expectedUrls = locales.flatMap(({ code }) =>
  expectedPaths.map((p) => `${site.url}${site.base}/${code}/${p}`),
);
for (const url of expectedUrls) {
  if (!sitemapUrls.includes(url)) fail(`sitemap: missing ${url}`);
}
if (sitemapUrls.includes(`${site.url}${site.base}/`))
  fail('sitemap: contains the redirecting root URL');
if (!sitemap.includes('hreflang')) fail('sitemap: missing xhtml:link hreflang alternates');
if (sitemapUrls.length !== expectedUrls.length) {
  fail(`sitemap: ${sitemapUrls.length} URLs, expected ${expectedUrls.length}`);
} else {
  ok(`sitemap lists all ${expectedUrls.length} localized URLs with hreflang alternates`);
}

// robots.txt.
const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
if (!robots.includes(`Sitemap: ${site.url}${site.base}/sitemap-index.xml`)) {
  fail('robots.txt: sitemap URL does not include the base path');
} else {
  ok('robots.txt points at the sitemap under the base path');
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log('\nAll checks passed.');
