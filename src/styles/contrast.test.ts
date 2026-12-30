/**
 * Keeps the token layer honest: every text/foreground/background and focus/outline pair
 * declared in `tokens.css` must meet WCAG 2.2 AA contrast (4.5:1 for text, 3:1 for UI
 * outlines and focus indicators) in both themes. When the official design tokens replace the
 * file, this test validates them the same way.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const CSS = await readFile(new URL('./tokens.css', import.meta.url), 'utf8');

function parseBlock(selector: string): Record<string, string> {
  const start = CSS.indexOf(`${selector} {`);
  assert.ok(start >= 0, `block "${selector}" not found`);
  const end = CSS.indexOf('}', start);
  const body = CSS.slice(start, end);
  const declarations: Record<string, string> = {};
  for (const match of body.matchAll(/(--zw-[\w-]+):\s*([^;]+);/g)) {
    declarations[match[1]!] = match[2]!.trim();
  }
  return declarations;
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
  const linear = [r!, g!, b!].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS = ['fg', 'fg-muted', 'link'] as const;
const UI_PAIRS = ['focus', 'border-strong'] as const;
const SURFACES = ['surface', 'surface-muted'] as const;

for (const theme of [':root', '.dark']) {
  test(`${theme} tokens: text pairs meet 4.5:1 and UI pairs meet 3:1 on every surface`, () => {
    const tokens = parseBlock(theme);
    for (const surface of SURFACES) {
      for (const text of TEXT_PAIRS) {
        const ratio = contrast(tokens[`--zw-color-${text}`]!, tokens[`--zw-color-${surface}`]!);
        assert.ok(ratio >= 4.5, `${theme} ${text} on ${surface}: ${ratio.toFixed(2)}:1`);
      }
      for (const ui of UI_PAIRS) {
        const ratio = contrast(tokens[`--zw-color-${ui}`]!, tokens[`--zw-color-${surface}`]!);
        assert.ok(ratio >= 3, `${theme} ${ui} on ${surface}: ${ratio.toFixed(2)}:1`);
      }
    }
  });
}

test('the dark theme overrides every color token declared by the light theme', () => {
  const light = parseBlock(':root');
  const dark = parseBlock('.dark');
  for (const name of Object.keys(light)) {
    if (name.startsWith('--zw-color-')) {
      assert.ok(name in dark, `.dark does not override ${name}`);
      assert.notEqual(dark[name], light[name], `${name} is identical in both themes`);
    }
  }
});
