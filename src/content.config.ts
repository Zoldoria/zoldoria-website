/**
 * Content collections. Products are JSON files validated against `productSchema`;
 * the file name (without extension) is the collection id and URL slug.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

import { productSchema } from './content/products.schema.ts';

const products = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/products' }),
  schema: productSchema,
});

export const collections = { products };
