# Zoldoria Website

The official public website of the **Zoldoria** ecosystem: a static, multilingual (English and Persian) site built with [Astro](https://astro.build) and deployed to GitHub Pages.

- **Production URL:** https://zoldoria.github.io/zoldoria-website/
- **Languages:** English (default, LTR) and Persian (RTL)
- **Status:** technical foundation; visual identity will be integrated once the official design system is ready

## Purpose

The website presents the whole Zoldoria ecosystem — the brand, the product catalogue, and company pages — in multiple languages. It is a static site with no backend, no analytics, and no client-side JavaScript beyond a small theme switcher. Product status is always explicit: a product is only presented as available once it has actually been released.

## Repository responsibilities

- [`zoldoria-hq`](https://github.com/Zoldoria/zoldoria-hq) (private) — strategy, product documentation, architecture decisions, ecosystem governance.
- [`zoldoria-platform`](https://github.com/Zoldoria/zoldoria-platform) (public) — application implementations, engineering infrastructure, shared packages.
- [`zoldoria-design`](https://github.com/Zoldoria/zoldoria-design) (private) — official visual identity, design tokens, components, UX standards.
- **`zoldoria-website`** (this repository, public) — **the official public website of the ecosystem**.

HQ decides _why_ and _what_; the platform, design, and website repositories implement _how_. Product data on the website must stay consistent with the product documentation in `zoldoria-hq`.

## Technology stack

All versions are pinned exactly in `package.json`; transitive versions are locked in `pnpm-lock.yaml`.

- **Node.js 26.14.0** — pinned in `package.json` (`devEngines`) and `.nvmrc`; the ecosystem baseline from HQ ADR-0001.
- **pnpm 12.29.0** — pinned through the `packageManager` field.
- **Astro 7.5.5** — static output (`output: 'static'`).
- **Tailwind CSS 4.3.5** — through the official `@tailwindcss/vite` plugin (the `@astrojs/tailwind` integration is Tailwind 3 only).
- **TypeScript 6.0.3** — `astro/tsconfigs/strict` plus `noUncheckedIndexedAccess`.
- **ESLint 10.17.0** — with `typescript-eslint`, `eslint-plugin-astro` and `eslint-plugin-jsx-a11y-x`.
- **Prettier 3.10.3** — with `prettier-plugin-astro`.
- **`@astrojs/sitemap` 3.7.8** — sitemap with `hreflang` alternates.
- **Node.js test runner** (built in) — unit tests for routing, translations, products and tokens; no extra test dependency.

## Prerequisites

- Node.js **26.14.0** (use `nvm`, `fnm`, or similar; the version is in `.nvmrc`)
- pnpm **12.29.0** (`corepack` is not shipped with Node 26; run `npm install -g pnpm@12.29.0` or let pnpm manage itself via the `packageManager` field)

pnpm enforces the pinned runtime and package manager declared in `package.json`.

## Installation

```sh
git clone https://github.com/Zoldoria/zoldoria-website.git
cd zoldoria-website
pnpm install --frozen-lockfile
```

## Development commands

- `pnpm dev` — start the dev server at `http://localhost:4321/zoldoria-website/` (the base path is applied locally too).
- `pnpm build` — production build to `dist/`.
- `pnpm preview` — serve the production build locally under the base path.
- `pnpm astro …` — run the Astro CLI directly.

## Build and validation commands

- `pnpm lint` — ESLint over TypeScript, scripts and Astro components (including accessibility rules).
- `pnpm typecheck` — `astro check`: types in `.ts` **and** `.astro` files.
- `pnpm format` / `pnpm format:check` — Prettier write / check.
- `pnpm test` — unit tests (Node.js test runner, TypeScript natively).
- `pnpm verify:dist` — validates `dist/` after a build: every route exists per language, `lang`/`dir` are correct, all internal links and assets are under the base path and resolve, canonical and `hreflang` tags are present, the sitemap and `robots.txt` are complete.
- `pnpm check` — `lint` + `typecheck` + `format:check` + `test`.

CI runs the full gate on every pull request and on every push to `main` before deploying.

## GitHub Pages deployment

- The site is a **project site** deployed to `https://zoldoria.github.io/zoldoria-website/`.
- `astro.config.ts` sets `site: 'https://zoldoria.github.io'` and `base: '/zoldoria-website'`. Every internal URL is generated through `localizePath()` / `assetUrl()` so the base path is never hardcoded; `pnpm verify:dist` fails the build if any link escapes the base path.
- `.github/workflows/deploy.yml` runs on pushes to `main`: quality gate → `pnpm build` → verify → `actions/upload-pages-artifact` → `actions/deploy-pages`. Permissions are least-privilege (`contents: read`; `pages: write` and `id-token: write` only on the deploy job).
- Repository setting (one-time): **Settings → Pages → Source = "GitHub Actions"**.

A custom domain can be set later by adding `public/CNAME`, changing `site`/`base` in `src/config/site.ts` and `astro.config.ts`, and removing the base path — `localizePath()` already handles an empty base.

## Multilingual architecture

Every language lives under its own prefix; English is the default and the site root redirects to it.

| English (LTR)               | Persian (RTL)               |
| --------------------------- | --------------------------- |
| `/en/`                      | `/fa/`                      |
| `/en/products/`             | `/fa/products/`             |
| `/en/products/image-tools/` | `/fa/products/image-tools/` |
| `/en/about/`                | `/fa/about/`                |
| `/en/contact/`              | `/fa/contact/`              |

- **One implementation per page.** Pages live in `src/pages/[lang]/…` and `getStaticPaths()` generates each of them for every locale, so nothing is duplicated between languages.
- **Typed translations.** UI strings live in `src/i18n/ui/en.ts` (the canonical shape) and `src/i18n/ui/fa.ts` (typed against it, so a missing Persian string does not compile). `useTranslations(locale)` returns a `t(key, params?)` function.
- **Routing helpers** in `src/i18n/routing.ts` build every URL from a `RouteRef` (which page) plus the locale and base path. The language switcher and `hreflang` tags use the same helpers, so switching language keeps the visitor on the same page.
- **Graceful fallbacks.** Missing strings fall back along `FALLBACK_LOCALES` at runtime; product content always exists in every language by schema, and a defensive reader (`getLocalizedContent`) plus a visible notice cover the day a product lacks a translation.
- **Direction.** `<html lang dir>` is set from `LOCALE_META`; templates use logical CSS properties (`ms-*`, `text-start`, …) so layouts mirror correctly.

Adding a language: add the locale to `LOCALES` and `LOCALE_META` in `src/i18n/config.ts`, create `src/i18n/ui/<code>.ts` typed as `Dictionary`, register it in `src/i18n/ui/index.ts`, and add the locale's path segments in `src/i18n/routing.ts`. The build and the tests tell you if anything is missing.

## Content: products

Products are JSON files in `src/content/products/` validated by the schema in `src/content/products.schema.ts` (Zod, through Astro Content Collections). Adding a product means adding one file — no code changes.

```json
{
  "id": "image-tools",
  "status": "coming-soon",
  "category": "image",
  "content": {
    "en": { "name": "…", "shortDescription": "…", "fullDescription": "…", "features": ["…"] },
    "fa": { "name": "…", "shortDescription": "…", "fullDescription": "…", "features": ["…"] }
  }
}
```

- `id` is the stable identifier and URL slug; it must equal the file name.
- `status` is one of `coming-soon`, `in-development`, `available`, `discontinued`. Never invent release dates — use the real status.
- `url` is the product's own URL. It is **only** surfaced when `status` is `available` (`getProductUrl`); unreleased products are shown with an explicit notice instead.
- Both languages are required; `pnpm test` validates every product file against the schema.

## Project structure

```
.
├── .github/workflows/deploy.yml   # CI + GitHub Pages deployment
├── astro.config.ts                # site, base, i18n routing, Tailwind, sitemap
├── eslint.config.js
├── scripts/verify-dist.mjs        # post-build verification of dist/
├── public/                        # static files served as-is (robots.txt, favicon)
└── src/
    ├── config/site.ts             # untranslated site constants (URL, base, GitHub org)
    ├── content.config.ts          # content collections
    ├── content/
    │   ├── products.schema.ts     # product schema (Zod) and types
    │   └── products/*.json        # product content, one file per product
    ├── i18n/
    │   ├── config.ts              # locales, default locale, metadata, fallbacks
    │   ├── routing.ts             # RouteRef, localizePath, assetUrl, alternatePaths
    │   ├── translate.ts           # typed t(), interpolation, counts
    │   └── ui/{en,fa,index}.ts    # UI dictionaries
    ├── lib/
    │   ├── product-status.ts      # lifecycle statuses and ordering
    │   └── products.ts            # sorting, URL gating, localized content
    ├── layouts/BaseLayout.astro   # HTML shell, skip link, header/footer, theme scripts
    ├── components/                # Head, SiteHeader, LanguageSwitcher, ThemeSwitcher,
    │                              # SiteFooter, ProductCard, ProductStatusBadge
    ├── pages/
    │   ├── index.astro            # redirects / → /en/
    │   ├── 404.astro              # bilingual not-found page
    │   └── [lang]/                # one implementation per page, generated per locale
    └── styles/
        ├── tokens.css             # TEMPORARY placeholder design tokens (replace later)
        └── global.css             # Tailwind + token bridge + base styles
```

`*.test.ts` files sit next to the modules they test.

## Design system integration strategy

The official design system lives in `zoldoria-design` and is still being produced. Until it is ready, the site uses a deliberately neutral, isolated placeholder token layer:

- `src/styles/tokens.css` holds every color, font, radius and spacing value as a CSS custom property, in light and dark themes.
- `src/styles/global.css` maps those variables into Tailwind's theme (`@theme inline`) so components use semantic utilities (`bg-surface`, `text-fg-muted`, `border-border`, `text-link`), never raw palette colors or hardcoded values.
- Components are structural and minimal on purpose; nothing that the design system will provide (buttons, inputs, brand artwork) has been designed here.

Integration therefore means replacing `tokens.css` with the official tokens and adjusting the `@theme` mapping — not rewriting components. Details, integration points and rules are in [`docs/design-system-integration.md`](docs/design-system-integration.md).

## Testing

Unit tests cover the pure modules (no browser, no framework): URL building under the base path, translation lookup, interpolation and fallback, dictionary parity between languages, Persian letter forms, product ordering and URL gating, schema validation of every product file, and WCAG contrast of the token layer. Rendered output is verified by `pnpm verify:dist` after each build.

## Git workflow

- `main` is the stable branch and the only source for deployment.
- Work on `feat/`, `fix/`, `chore/`, `docs/` or `refactor/` branches and open pull requests; commit messages follow Conventional Commits.
- Never commit secrets, `.env` files, build output or dependency directories.

See [`AGENTS.md`](AGENTS.md) for the full working rules.

## License

[MIT](LICENSE) © Zoldoria
