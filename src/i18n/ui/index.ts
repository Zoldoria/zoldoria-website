/**
 * UI dictionaries per locale. `en` defines the shape; every other locale is typed against it.
 * Pure data: safe to import from Astro components and from the Node test runner.
 */
import type { Locale } from '../config.ts';
import { en, type Dictionary } from './en.ts';
import { fa } from './fa.ts';

export const dictionaries: Readonly<Record<Locale, Dictionary>> = { en, fa };

export type { Dictionary };
