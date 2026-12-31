// @ts-check
import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default defineConfig(
  globalIgnores(['dist/', '.astro/']),

  // JavaScript / TypeScript baseline.
  js.configs.recommended,
  tseslint.configs.recommended,

  // Astro components (the plugin auto-detects the TypeScript parser installed here).
  astro.configs.recommended,
  // Accessibility rules applied to Astro templates (uses eslint-plugin-jsx-a11y-x).
  astro.configs['jsx-a11y-recommended'],

  {
    files: ['**/*.astro'],
    rules: {
      // Astro components have no exports; unused variable detection in templates is unreliable
      // because the compiler treats frontmatter and template as one scope.
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },

  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        // Browser globals used inside page.evaluate() callbacks in scripts/test-a11y.mjs.
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        location: 'readonly',
        innerHeight: 'readonly',
        getComputedStyle: 'readonly',
      },
    },
  },
);
