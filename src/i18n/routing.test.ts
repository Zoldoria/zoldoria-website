import assert from 'node:assert/strict';
import test from 'node:test';

import { LOCALES, type Locale } from './config.ts';
import {
  absoluteUrl,
  alternatePaths,
  assetUrl,
  localizePath,
  normalizeBase,
  routeSegments,
  type RouteRef,
} from './routing.ts';

const ALL_ROUTES: readonly RouteRef[] = [
  { route: 'home' },
  { route: 'products' },
  { route: 'product', slug: 'image-tools' },
  { route: 'about' },
  { route: 'contact' },
];

test('normalizeBase handles every accepted spelling of the base path', () => {
  assert.equal(normalizeBase('/zoldoria-website'), '/zoldoria-website/');
  assert.equal(normalizeBase('/zoldoria-website/'), '/zoldoria-website/');
  assert.equal(normalizeBase('zoldoria-website'), '/zoldoria-website/');
  assert.equal(normalizeBase('/'), '/');
  assert.equal(normalizeBase(''), '/');
});

test('assetUrl joins the base path and a public file path with exactly one slash', () => {
  // Astro exposes BASE_URL without a trailing slash; a naive `${base}${file}` would break.
  assert.equal(assetUrl('/zoldoria-website', 'favicon.svg'), '/zoldoria-website/favicon.svg');
  assert.equal(
    assetUrl('/zoldoria-website/', '/sitemap-index.xml'),
    '/zoldoria-website/sitemap-index.xml',
  );
  assert.equal(assetUrl('/', 'favicon.svg'), '/favicon.svg');
  assert.equal(assetUrl('', 'favicon.svg'), '/favicon.svg');
});

test('localizePath prefixes base path and locale and always ends with a slash', () => {
  assert.equal(localizePath('/zoldoria-website', 'en', { route: 'home' }), '/zoldoria-website/en/');
  assert.equal(
    localizePath('/zoldoria-website/', 'fa', { route: 'products' }),
    '/zoldoria-website/fa/products/',
  );
  assert.equal(
    localizePath('/zoldoria-website', 'en', { route: 'product', slug: 'image-tools' }),
    '/zoldoria-website/en/products/image-tools/',
  );
  assert.equal(localizePath('', 'fa', { route: 'contact' }), '/fa/contact/');
});

test('every route exists in every locale and keeps the product slug shared', () => {
  for (const locale of LOCALES) {
    for (const ref of ALL_ROUTES) {
      const path = localizePath('/zoldoria-website', locale, ref);
      assert.ok(path.startsWith(`/zoldoria-website/${locale}/`), `${locale}: ${path}`);
      assert.ok(path.endsWith('/'), `${locale}: ${path}`);
    }
  }
  assert.deepEqual(routeSegments('en', { route: 'product', slug: 'image-tools' }), [
    'products',
    'image-tools',
  ]);
  assert.deepEqual(routeSegments('fa', { route: 'product', slug: 'image-tools' }), [
    'products',
    'image-tools',
  ]);
  assert.deepEqual(routeSegments('en', { route: 'home' }), []);
});

test('alternatePaths lists the same page in every locale (or the given subset)', () => {
  assert.deepEqual(alternatePaths('/zoldoria-website', { route: 'about' }), [
    { locale: 'en', path: '/zoldoria-website/en/about/' },
    { locale: 'fa', path: '/zoldoria-website/fa/about/' },
  ]);
  const subset: readonly Locale[] = ['fa'];
  assert.deepEqual(alternatePaths('/zoldoria-website', { route: 'about' }, subset), [
    { locale: 'fa', path: '/zoldoria-website/fa/about/' },
  ]);
});

test('absoluteUrl resolves site-relative paths against the Pages origin', () => {
  assert.equal(
    absoluteUrl('https://zoldoria.github.io', '/zoldoria-website/en/'),
    'https://zoldoria.github.io/zoldoria-website/en/',
  );
  // Resolution must not depend on whether the origin itself contains a path.
  assert.equal(
    absoluteUrl(new URL('https://zoldoria.github.io/zoldoria-website/'), '/zoldoria-website/fa/'),
    'https://zoldoria.github.io/zoldoria-website/fa/',
  );
});
