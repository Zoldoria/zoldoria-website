#!/usr/bin/env node
/**
 * Accessibility audit of the production build: axe-core (WCAG 2.2 A/AA) on every page, in both
 * themes, both languages and at desktop, tablet, phone and 320px reflow widths. Also verifies
 * the theme behavior in a real browser: the stored choice wins over the system preference, the
 * first-paint script applies it without a flash, the switch is keyboard-operable, and the skip
 * link moves focus to the main landmark.
 *
 *   pnpm build && pnpm test:a11y
 *
 * Exits non-zero on any violation or failed behavior check. A machine-readable report is written
 * to dist/a11y-report.json (build output, not committed).
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = join(ROOT, 'dist');
const THEMES = ['light', 'dark'];
const VIEWPORTS = [
  [1440, 900, 'desktop'],
  [820, 1100, 'tablet'],
  [390, 844, 'mobile'],
  [320, 800, 'reflow'],
];

function readBase() {
  const source = readFileSyncText('src/config/site.ts');
  const base = /base:\s*'([^']+)'/.exec(source)?.[1];
  if (!base) throw new Error('Could not read `base` from src/config/site.ts');
  return base;
}

function readFileSyncText(path) {
  return readFileSync(join(ROOT, path), 'utf8');
}

const siteBase = readBase();
const productSlugs = (await readdir(join(ROOT, 'src/content/products')))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.replace(/\.json$/, ''));
const PATHS = [
  '',
  'products/',
  ...productSlugs.map((slug) => `products/${slug}/`),
  'about/',
  'contact/',
];
const LOCALES = ['en', 'fa'];

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

/** Zero-dependency static server for dist/ under the base path. */
function startServer() {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      if (!path.startsWith(`${siteBase}/`)) throw new Error('not under base');
      path = path.slice(siteBase.length);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(DIST, path));
      if (!file.startsWith(DIST + sep)) throw new Error('forbidden');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end(await readFile(join(DIST, '404.html')));
    }
  });
  return new Promise((resolvePromise) =>
    server.listen(0, '127.0.0.1', () => resolvePromise(server)),
  );
}

const axeSource = await readFile(join(ROOT, 'node_modules/axe-core/axe.min.js'), 'utf8');
const server = await startServer();
const origin = `http://127.0.0.1:${server.address().port}${siteBase}`;
const report = {
  generatedAt: new Date().toISOString(),
  standard: 'WCAG 2.2 AA (axe-core wcag2a, wcag2aa, wcag22aa)',
  results: [],
  violations: [],
  behavior: {},
  reflow: [],
};
const browser = await chromium.launch();

async function audit(page, url, { theme, locale, viewport }) {
  await page.goto(url, { waitUntil: 'load' });
  const applied = await page.evaluate(() => document.documentElement.dataset.theme);
  if (applied !== theme)
    report.violations.push({
      page: url,
      theme,
      viewport,
      id: 'theme-not-applied',
      help: `expected data-theme="${theme}", got "${applied}"`,
      nodes: 1,
    });
  if (viewport === 'reflow') {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    report.reflow.push({ url, locale, theme, overflow });
    if (overflow > 0)
      report.violations.push({
        page: url,
        theme,
        viewport,
        id: 'horizontal-overflow',
        help: `page scrolls horizontally by ${overflow}px at 320px`,
        nodes: 1,
      });
    return;
  }
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => {
    const run = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
    });
    return {
      violations: run.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.length,
        targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
      })),
      passes: run.passes.length,
      incomplete: run.incomplete.length,
    };
  });
  const entry = {
    url,
    locale,
    theme,
    viewport,
    violations: result.violations.length,
    passes: result.passes,
    incomplete: result.incomplete,
  };
  report.results.push(entry);
  for (const v of result.violations) report.violations.push({ url, theme, viewport, ...v });
  console.log(
    `${locale} ${theme.padEnd(5)} ${viewport.padEnd(7)} ${url.replace(origin, '').padEnd(28)} violations: ${result.violations.length}${result.violations.length ? ' · ' + result.violations.map((v) => `${v.id} (${v.nodes})`).join(', ') : ''}`,
  );
}

for (const theme of THEMES) {
  for (const [width, height, name] of VIEWPORTS) {
    // The emulated system preference deliberately contradicts the stored choice.
    const context = await browser.newContext({
      viewport: { width, height },
      colorScheme: theme === 'dark' ? 'light' : 'dark',
    });
    await context.addInitScript((t) => localStorage.setItem('zld-theme', t), theme);
    const page = await context.newPage();
    for (const locale of LOCALES) {
      for (const path of PATHS)
        await audit(page, `${origin}/${locale}/${path}`, { theme, locale, viewport: name });
    }
    if (name === 'desktop')
      await audit(page, `${origin}/missing-page/`, { theme, locale: 'en', viewport: name });
    await context.close();
  }
}

// Keyboard and theme behavior on the English home page (system preference light, no stored choice).
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
  });
  const page = await context.newPage();
  await page.goto(`${origin}/en/`, { waitUntil: 'load' });
  const firstPaint = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    toggleShown: getComputedStyle(document.querySelector('[data-theme-toggle]')).display !== 'none',
  }));
  await page.keyboard.press('Tab');
  const skip = await page.evaluate(() => {
    const el = document.activeElement;
    const box = el.getBoundingClientRect();
    return {
      isSkip: el.classList.contains('skip-link'),
      visible: box.top >= 0 && box.bottom <= innerHeight && box.width > 0,
    };
  });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  const skipped = await page.evaluate(
    () => document.activeElement?.id === 'main' && location.hash === '#main',
  );
  await page.evaluate(() => document.querySelector('[data-theme-toggle]').focus());
  const labelBefore = await page.getAttribute('[data-theme-toggle]', 'aria-label');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  const afterToggle = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    stored: localStorage.getItem('zld-theme'),
    label: document.querySelector('[data-theme-toggle]').getAttribute('aria-label'),
  }));
  await page.reload({ waitUntil: 'load' });
  const afterReload = await page.evaluate(() => document.documentElement.dataset.theme);
  report.behavior = {
    firstPaint,
    skipLink: skip,
    skipLinkMovesFocus: skipped,
    labelBefore,
    afterToggle,
    themeAfterReload: afterReload,
  };
  console.log(
    `behavior: first paint ${firstPaint.theme} (switch shown: ${firstPaint.toggleShown}), skip link first=${skip.isSkip} visible=${skip.visible}, moves focus=${skipped}, toggle "${labelBefore}" -> ${afterToggle.theme} (stored ${afterToggle.stored}, label "${afterToggle.label}"), after reload ${afterReload}`,
  );
  await context.close();
}

await browser.close();
server.close();

await mkdir(DIST, { recursive: true });
await writeFile(join(DIST, 'a11y-report.json'), `${JSON.stringify(report, null, 2)}\n`);

const behaviorOk =
  report.behavior.firstPaint.theme === 'light' &&
  report.behavior.firstPaint.toggleShown &&
  report.behavior.skipLink.isSkip &&
  report.behavior.skipLink.visible &&
  report.behavior.skipLinkMovesFocus &&
  report.behavior.afterToggle.theme === 'dark' &&
  report.behavior.afterToggle.stored === 'dark' &&
  report.behavior.themeAfterReload === 'dark';

console.log(
  `\n${report.results.length} page/theme/viewport audits, ${report.reflow.length} reflow checks, ${report.violations.length} violations; behavior ${behaviorOk ? 'ok' : 'FAILED'}`,
);
if (report.violations.length > 0 || !behaviorOk) process.exit(1);
