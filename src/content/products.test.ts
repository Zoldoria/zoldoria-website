/**
 * Validates every product file against the schema, so content mistakes fail in `pnpm test`
 * (and therefore in CI) before any Astro build runs.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { productSchema } from './products.schema.ts';

const PRODUCTS_DIR = new URL('./products/', import.meta.url);

async function loadProducts(): Promise<Array<{ file: string; data: unknown }>> {
  const files = (await readdir(PRODUCTS_DIR)).filter((name) => name.endsWith('.json'));
  return Promise.all(
    files.map(async (file) => ({
      file,
      data: JSON.parse(await readFile(new URL(file, PRODUCTS_DIR), 'utf8')),
    })),
  );
}

test('every product file parses and satisfies the schema', async () => {
  const products = await loadProducts();
  assert.ok(products.length >= 1, 'no products found');
  for (const { file, data } of products) {
    const result = productSchema.safeParse(data);
    assert.ok(result.success, `${file}: ${result.success ? '' : result.error.message}`);
  }
});

test('product ids match their file names and slugs are unique', async () => {
  const products = await loadProducts();
  const ids = new Set<string>();
  for (const { file, data } of products) {
    const parsed = productSchema.parse(data);
    assert.equal(parsed.id, file.replace(/\.json$/, ''), `${file} id mismatch`);
    assert.ok(!ids.has(parsed.id), `duplicate id ${parsed.id}`);
    ids.add(parsed.id);
  }
});

test('short descriptions fit meta description limits and content exists for every locale', async () => {
  const products = await loadProducts();
  for (const { file, data } of products) {
    const parsed = productSchema.parse(data);
    for (const locale of ['en', 'fa'] as const) {
      const content = parsed.content[locale];
      assert.ok(
        content.shortDescription.length <= 160,
        `${file} ${locale} shortDescription too long`,
      );
      assert.ok(
        content.fullDescription.length > content.shortDescription.length,
        `${file} ${locale}`,
      );
    }
  }
});
