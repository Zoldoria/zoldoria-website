# AGENTS.md — Working Guide for the Zoldoria Website

Guidance for AI coding agents and developers continuing this repository. The README explains
what the project is; this file explains how to work in it correctly. `zoldoria-hq` remains the
source of truth for strategy, product status and ecosystem standards.

## Project architecture

- **Static Astro site** (`output: 'static'`) deployed as a GitHub Pages _project site_ under the base path `/zoldoria-website`. There is no backend, no serverless functions, no analytics, no React.
- **One page implementation per route**, generated for every locale through `src/pages/[lang]/…` + `getStaticPaths()`. Never copy a page into per-language folders.
- **Typed content collections** for products (`src/content/products/*.json`, schema in `src/content/products.schema.ts`).
- **Pure, dependency-free modules** for everything testable (`src/i18n/*`, `src/lib/*`): no `astro:*` imports there, so they run in the Node test runner. Components and pages are thin wrappers around them.
- **Theme** (light/dark) is class-driven (`.dark` on `<html>`) and implemented by two inline scripts in `src/layouts/BaseLayout.astro`. This is the only JavaScript on the site; keep it that way unless a requirement justifies more.
- **Styling** is Tailwind CSS v4 through `@tailwindcss/vite`, driven by semantic utilities mapped from the temporary token layer (`src/styles/tokens.css` → `src/styles/global.css`).

## File organization

```
src/
  config/site.ts          site constants (URL, base path, GitHub org) — not translated
  content.config.ts       content collections
  content/                product schema + product JSON files
  i18n/config.ts          locales, default locale, LOCALE_META, fallbacks  (must stay dependency-free)
  i18n/routing.ts         RouteRef, localizePath, assetUrl, alternatePaths (must stay dependency-free)
  i18n/translate.ts       t(), interpolation, counts
  i18n/ui/                dictionaries: en.ts (canonical shape), fa.ts, index.ts
  lib/                    product status model and helpers (pure)
  layouts/BaseLayout.astro
  components/             Head, SiteHeader, LanguageSwitcher, ThemeSwitcher, SiteFooter, ProductCard, ProductStatusBadge
  pages/                  index.astro (redirect), 404.astro, [lang]/…
  styles/                 tokens.css (temporary), global.css
scripts/verify-dist.mjs   post-build verification of dist/
.github/workflows/deploy.yml
```

Tests (`*.test.ts`) are colocated with the module they test.

## Coding conventions

- TypeScript everywhere; `astro/tsconfigs/strict` plus `noUncheckedIndexedAccess` and `noUnusedLocals`. Type errors fail the build (`pnpm typecheck`).
- Relative imports use explicit `.ts` / `.astro` extensions (required by Astro's TypeScript preset and by the Node test runner). No path aliases.
- Use `import type` for types (`verbatimModuleSyntax` is on).
- No `enum`, no namespaces, no parameter properties: the Node test runner strips types natively and only supports erasable syntax.
- Format with Prettier (`pnpm format`); lint with ESLint (`pnpm lint`), including the Astro and accessibility rules. Do not disable rules without a comment explaining why.
- UI copy never lives in components. Every user-facing string goes into the dictionaries.
- Astro 7 uses the Rust compiler and JSX-style whitespace handling (`compressHTML: 'jsx'`): close every tag, and add `{" "}` between inline elements that must be separated by a space when they sit on different lines.
- URLs: never hardcode `/zoldoria-website/…` or concatenate `import.meta.env.BASE_URL` (it has **no** trailing slash). Use `localizePath(base, locale, routeRef)` for pages and `assetUrl(base, path)` for files in `public/`.
- Use logical CSS properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`) so Persian (RTL) mirrors correctly. Never use `left`/`right`/`ml-*`/`mr-*` for layout.

## Development workflow

1. Create a branch: `feat/`, `fix/`, `chore/`, `docs/`, or `refactor/`.
2. Make focused changes; keep unrelated files untouched.
3. Run the full gate before committing: `pnpm check` (lint, typecheck, format check, tests), then `pnpm build && pnpm verify:dist`.
4. Update documentation (README, this file, `docs/`) when architecture or behavior changes.
5. Review the final diff; commit with a Conventional Commit message; open a pull request.

## Testing requirements

- `pnpm test` must pass. It runs with Node's built-in test runner over `src/**/*.test.ts`.
- Pure logic (routing, translations, product rules, schema validation, token contrast) **must** have unit tests. Add or extend tests with every change to these modules.
- Every product JSON file is validated by `src/content/products.test.ts`; treat content changes like code changes.
- After every build, run `pnpm verify:dist`. It fails on missing routes, wrong `lang`/`dir`, links or assets outside the base path, broken internal links, missing canonical/`hreflang` tags, or an incomplete sitemap.
- Manually verify, in both languages and both themes: navigation, the language switcher (must keep the current page), the theme switcher, keyboard navigation and visible focus.
- Do not report a check as passed unless it actually ran and completed successfully.

## Localization rules

- English (`en`) is the default locale and defines the dictionary shape (`src/i18n/ui/en.ts`). Every other locale is typed as `Dictionary`, so missing or extra keys are compile errors.
- Locale configuration lives only in `src/i18n/config.ts`; route segments only in `src/i18n/routing.ts`.
- Persian (`fa`) is RTL: `<html dir>` comes from `LOCALE_META`. Keep Latin brand names ("Zoldoria", product names) in Latin script; the bidi algorithm handles them.
- Use Persian letter forms (ی, ک) and the zero-width non-joiner (‌) correctly; `src/i18n/ui/ui.test.ts` fails on Arabic-only forms (ي, ك).
- Counts are localized with `translateCount()` / `formatCount()` (Persian digits for `fa`).
- Missing translations: the runtime falls back along `FALLBACK_LOCALES`; never render an empty string. Pages that exist only in some locales pass `availableLocales` to `BaseLayout` so the switcher and `hreflang` stay correct.
- Add a language by extending `LOCALES`/`LOCALE_META`, adding a dictionary file, registering it in `src/i18n/ui/index.ts`, and adding route segments — nothing else should need to change.

## Content rules (products)

- One JSON file per product in `src/content/products/`; the file name is the `id`/slug.
- `status` must be the real lifecycle status (`coming-soon`, `in-development`, `available`, `discontinued`). Never invent release dates or present unreleased functionality as available.
- `url` is only surfaced when `status` is `available` (`getProductUrl`). Keep it that way.
- Both `en` and `fa` content are required by the schema.

## Git workflow

- `main` is the stable branch and the only deployment source (GitHub Actions deploys on push to `main`).
- Never commit directly to `main` except for explicitly approved repository setup. Open a pull request for everything else.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`), imperative mood, focused scope.
- Never force-push, never discard user changes, never merge without approval.
- Never commit `node_modules/`, `dist/`, `.astro/`, `.env*`, logs, or credentials.

## Design system integration rules

- The visual identity is defined in `zoldoria-design`, not here. Do not invent brand colors, typography, logos or icons.
- All temporary visual values live in `src/styles/tokens.css`; components consume them only through the semantic Tailwind utilities mapped in `src/styles/global.css`.
- Never use raw palette utilities (`bg-slate-900`), inline styles, or new hardcoded values in components. Add a token and a mapping instead.
- Do not add component libraries, icon packages or CSS frameworks as placeholders.
- Keep semantics stable while the skin changes: landmarks, `aria-*` attributes, the skip link, `data-status`, `data-theme-toggle`.
- `src/styles/contrast.test.ts` enforces WCAG 2.2 AA contrast on the token layer in both themes; it applies to the official tokens when they replace the placeholder.
- Follow `docs/design-system-integration.md` when the official tokens arrive.

## Security requirements

- Never commit secrets, API keys, tokens, private keys or production environment files. The site needs none.
- No third-party scripts, trackers or analytics. External requests are limited to the site's own assets; links to other sites (`github.com/Zoldoria`) are plain links.
- Keep inline scripts to the theme handling in `BaseLayout.astro`; any new script must be reviewed for XSS surface (no `set:html` with untrusted data, no `innerHTML` with user input).
- Content files are trusted (validated by schema), but escape all dynamic values through Astro's default text escaping; do not use `set:html` for product content.
- Keep dependencies purposeful; review additions and run `pnpm audit` when adding packages. All versions are pinned exactly and the lockfile is committed.
- GitHub Actions: least-privilege permissions (`contents: read` by default; `pages: write` and `id-token: write` only on the deploy job). Use official actions.
- Do not link to private repositories (`zoldoria-hq`, `zoldoria-design`) from the public site or its content.
