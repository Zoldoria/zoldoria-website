/**
 * Components and pages consume the design system only through semantic tokens: no raw colors,
 * no literal font names, no inline styles, no retired placeholder variables and no raw Tailwind
 * palette utilities. The generated files in `src/design-system/` are the single exception.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const GENERATED = new Set([
  'design-system/tokens.css',
  'design-system/tailwind.css',
  'design-system/fonts.css',
]);

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(astro|css)$/.test(entry.name)) yield path;
  }
}

const FORBIDDEN: readonly { name: string; pattern: RegExp }[] = [
  { name: 'hex color', pattern: /#[0-9a-fA-F]{3,8}\b/ },
  { name: 'rgb()/hsl() color', pattern: /\brgba?\(|\bhsla?\(/ },
  {
    name: 'raw Tailwind palette utility',
    pattern:
      /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
  },
  { name: 'retired placeholder token (--zw-*)', pattern: /--zw-/ },
  { name: 'literal font family', pattern: /font-family:\s*['"]/ },
  { name: 'literal z-index', pattern: /z-index:\s*\d/ },
  { name: 'inline style attribute', pattern: /\sstyle\s*=/ },
];

test('no raw visual values appear outside the generated design-system files', async () => {
  let checked = 0;
  for await (const path of walk(SRC)) {
    const name = relative(SRC, path).split('\\').join('/');
    if (GENERATED.has(name)) continue;
    const source = await readFile(path, 'utf8');
    for (const { name: what, pattern } of FORBIDDEN) {
      const match = pattern.exec(source);
      assert.equal(match, null, `${name} contains a ${what}: "${match?.[0]}"`);
    }
    checked += 1;
  }
  assert.ok(checked > 10, `expected to scan the site sources, found ${checked} files`);
});
