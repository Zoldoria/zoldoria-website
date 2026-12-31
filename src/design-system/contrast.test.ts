/**
 * Keeps the exported token layer honest: every pairing this website actually renders must meet
 * WCAG 2.2 AA contrast in both themes (4.5:1 for text, 3:1 for control boundaries and focus
 * indicators). The design system checks 146 pairings on its own; this test independently
 * recomputes the subset the site uses, so a drifted or corrupted export cannot ship.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const CSS = await readFile(new URL('./tokens.css', import.meta.url), 'utf8');
const THEMES = { light: ':root', dark: '[data-theme="dark"]' } as const;

function parseBlock(selector: string): Record<string, string> {
  const start = CSS.indexOf(`${selector} {`);
  assert.ok(start >= 0, `block "${selector}" not found`);
  const end = CSS.indexOf('}', start);
  const declarations: Record<string, string> = {};
  for (const match of CSS.slice(start, end).matchAll(/(--zld-[\w-]+):\s*([^;]+);/g)) {
    declarations[match[1]!] = match[2]!.trim();
  }
  return declarations;
}

const TOKEN = '--zld-color-';

/** Resolves a color role to its hex value; transparent roles cannot be contrast-checked. */
function color(tokens: Record<string, string>, role: string): string {
  const value = tokens[`${TOKEN}${role}`];
  assert.ok(value, `token "${role}" is missing`);
  assert.match(value, /^#[0-9a-f]{6}$/i, `token "${role}" is not an opaque hex color (${value})`);
  return value;
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
  const linear = [r!, g!, b!].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Surfaces the site paints behind text: page canvas, cards and the top bar, sunken wells. */
const SURFACES = ['bg-canvas', 'bg-surface', 'bg-sunken', 'bg-topbar'];

/** Text roles the site uses, each of which must be readable on every surface above. */
const TEXT_ROLES = ['text-default', 'text-muted', 'text-link-default', 'text-link-hover'];

/** Text on its own fill: `[foreground, background]`. */
const TEXT_ON_FILL: readonly (readonly [string, string])[] = [
  ['action-primary-text', 'action-primary-bg'],
  ['action-primary-text', 'action-primary-hover'],
  ['action-primary-text', 'action-primary-active'],
  ['action-secondary-text', 'action-secondary-bg'],
  ['action-secondary-text', 'action-secondary-hover'],
  ['action-secondary-text', 'action-secondary-active'],
  ['action-quiet-text', 'action-quiet-hover'],
  ['action-quiet-text', 'action-quiet-active'],
  ['text-on-accent', 'accent-bg'],
  ['accent-text', 'accent-soft'],
  ['feedback-success-text', 'feedback-success-bg'],
  ['feedback-info-text', 'feedback-info-bg'],
  ['feedback-warning-text', 'feedback-warning-bg'],
  ['feedback-danger-text', 'feedback-danger-bg'],
  ['text-brand', 'bg-selected'],
];

/**
 * Control boundaries, focus rings and meaningful graphics: `[indicator, adjacent]`. Badge and
 * alert borders are deliberately absent: they are decorative, because the word carries the
 * meaning, so no contrast minimum applies to them.
 */
const INDICATORS: readonly (readonly [string, string])[] = [
  ...SURFACES.flatMap(
    (surface) =>
      [
        ['border-strong', surface],
        ['focus-ring', surface],
      ] as const,
  ),
  ['action-secondary-border', 'action-secondary-bg'],
  ['action-secondary-border', 'bg-canvas'],
  ['action-secondary-border', 'bg-surface'],
  // The outline that separates a lantern fill from the light surface behind it.
  ['accent-border', 'bg-surface'],
  ['accent-border', 'bg-canvas'],
];

for (const [theme, selector] of Object.entries(THEMES)) {
  const tokens = parseBlock(selector);

  test(`${theme} theme: text roles meet 4.5:1 on every surface the site uses`, () => {
    for (const surface of SURFACES) {
      for (const role of TEXT_ROLES) {
        const ratio = contrast(color(tokens, role), color(tokens, surface));
        assert.ok(ratio >= 4.5, `${theme} ${role} on ${surface}: ${ratio.toFixed(2)}:1`);
      }
    }
  });

  test(`${theme} theme: text on fills meets 4.5:1`, () => {
    for (const [foreground, background] of TEXT_ON_FILL) {
      const ratio = contrast(color(tokens, foreground), color(tokens, background));
      assert.ok(ratio >= 4.5, `${theme} ${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
    }
  });

  test(`${theme} theme: boundaries and focus rings meet 3:1 against adjacent colors`, () => {
    for (const [indicator, adjacent] of INDICATORS) {
      const ratio = contrast(color(tokens, indicator), color(tokens, adjacent));
      assert.ok(ratio >= 3, `${theme} ${indicator} against ${adjacent}: ${ratio.toFixed(2)}:1`);
    }
  });

  test(`${theme} theme: declares a matching color-scheme so native controls follow the theme`, () => {
    const expected = theme === 'dark' ? 'dark' : 'light';
    assert.match(
      CSS.slice(CSS.indexOf(`${selector} {`), CSS.indexOf('}', CSS.indexOf(`${selector} {`))),
      new RegExp(`color-scheme:\\s*${expected};`),
    );
  });
}

test('the dark theme overrides every color token declared by the light theme', () => {
  const light = parseBlock(THEMES.light);
  const dark = parseBlock(THEMES.dark);
  const lightColors = Object.keys(light).filter((name) => name.startsWith(TOKEN));
  assert.ok(lightColors.length > 50, 'expected a full semantic color palette');
  for (const name of lightColors) {
    assert.ok(name in dark, `the dark theme does not override ${name}`);
  }
});

test('raw color scales are not exported: color reaches the UI only through semantic roles', () => {
  const scales = /--zld-color-(ink|teal|green|gold|amber|red|slate)-/;
  assert.doesNotMatch(CSS, scales);
});
