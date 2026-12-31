# Design System Integration

The website is implemented with the official Zoldoria design system (`@zoldoria/design`), produced
in the private repository [`zoldoria-design`](https://github.com/Zoldoria/zoldoria-design). This
document records exactly what was integrated, how the public build works without access to the
private repository, and how to update the integration.

## Source of truth

|             |                                                                                       |
| ----------- | ------------------------------------------------------------------------------------- |
| Package     | `@zoldoria/design`                                                                    |
| Version     | `0.1.0`                                                                               |
| Commit      | `9807bc8cd2d8a58a2263f26750dac3b59b21248f` (branch `main`)                            |
| Direction   | "A Moonlit Toolset": canopy teal, lantern gold, foliage green, mist/midnight neutrals |
| Exported on | see `exportedAt` in `src/design-system/manifest.json`                                 |

The design repository decides how Zoldoria looks; this repository only implements it. Nothing in
this repository defines colors, typefaces, radii, motion or spacing values.

## How the design system reaches a public repository

The website is public and its CI runs on GitHub-hosted runners without secrets. The design
system is private. Four distribution methods were evaluated before implementing:

| Method                                                                                                              | Works in public CI without secrets                                                                     | Verdict                                     |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| Private Git dependency (`"zoldoria-design": "github:Zoldoria/zoldoria-design#…"`)                                   | No. `pnpm install` needs a token; a token in the public repository is a secret in a public repository. | Rejected                                    |
| GitHub Packages (`@zoldoria/design` on GitHub's npm registry)                                                       | No. Reading requires a read token, even for public packages on GitHub Packages.                        | Rejected                                    |
| **Committed export of the generated artifacts** (`src/design-system/`, written by `scripts/sync-design-system.mjs`) | Yes. The export is ordinary committed text; fonts come from public npm packages.                       | **Implemented**                             |
| Public npm package (`@zoldoria/design` on registry.npmjs.org)                                                       | Yes. `pnpm install` resolves it like any dependency and the lockfile pins the exact version.           | Recommended follow-up; see the ADR proposal |

The committed export is the only method available today that needs no credentials and no
publishing infrastructure. Its cost is a manual sync step whenever the design system changes,
which the checks below keep honest. Publishing `@zoldoria/design` to the public npm registry is
the better long-term distribution: the compiled CSS is public anyway once the website ships it,
a published package carries its own version, and the website would depend on
`@zoldoria/design@0.1.0` directly. That decision belongs to `zoldoria-hq` and is prepared as an
ADR proposal (`ADR-0002: Distribution of the design system to public repositories`).

## Exported files

Everything generated lives in one isolated directory, `src/design-system/` (see its
[README](../src/design-system/README.md)):

```
src/design-system/
  tokens.css      dist/tokens.css, verbatim: every semantic token as a --zld-* custom property,
                  light on :root and dark on [data-theme="dark"], each with its color-scheme
  tailwind.css    dist/tailwind.css, verbatim: the official Tailwind v4 mapping and shadcn/ui aliases
  fonts.css       @font-face rules for the four official typefaces, URLs rewritten to the
                  public @fontsource-variable/* packages
  manifest.json   provenance: package, version, commit, SHA-256 per file, font package versions
  *.test.ts       integrity and contrast guards (not generated)
```

Not exported on purpose: `dist/primitives.css` and `dist/tokens.json` (raw color scales and
JavaScript values; the site has no JavaScript token consumer), the showcase, and any design
repository source or development dependency. No font binary is committed: Vite bundles the six
`.woff2` files from the npm packages at build time and emits them under `dist/_astro/`.

## Typography

| Role                               | Typeface                                    | Usage on the site                                 |
| ---------------------------------- | ------------------------------------------- | ------------------------------------------------- |
| Display and headings 1–2, wordmark | Bricolage Grotesque (600–700, optical size) | `h1`, `h2`, hero title, wordmark                  |
| Body, headings 3–4, labels         | Hanken Grotesk (400–600)                    | everything else                                   |
| Code-like values                   | JetBrains Mono (400)                        | available through `font-mono`; not currently used |
| Persian                            | Vazirmatn (400–600)                         | applied automatically under `lang="fa"`           |

- Sources: `@fontsource-variable/bricolage-grotesk` 6.0.2, `@fontsource-variable/hanken-grotesk`
  6.0.1, `@fontsource-variable/jetbrains-mono` 6.0.1, `@fontsource-variable/vazirmatn` 6.0.1 —
  the same packages and versions the design repository declares. All four typefaces are licensed
  under the SIL Open Font License 1.1.
- The Fontsource stylesheets register the families as `'Hanken Grotesk Variable'` and so on,
  while the tokens reference `'Hanken Grotesk'`. The exported `fonts.css` therefore declares the
  `@font-face` rules with the token family names, exactly as the design repository's showcase does.
- Type roles come from the tokens (`--zld-text-heading-1-*`, `--zld-text-body-md-*`, …) and are
  exposed as utilities in `src/styles/global.css` (`t-display`, `t-heading-1`…`t-heading-4`,
  `t-title`, `t-body-lg`, `t-body-sm`, `t-label`, `t-caption`, `t-muted`). `h1`–`h4` receive their
  roles in the base layer; headings keep their structural level.
- Persian (`:lang(fa)`) switches the heading, body and UI families to Vazirmatn, grows line
  heights by 0.2 and removes letter tracking, following the design system's multilingual rules.
  The wordmark stays in Bricolage Grotesque in every language.
- Layouts use logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `margin-inline`)
  so pages mirror without changes; the one directional icon (the back chevron) mirrors with
  `rtl:rotate-180`.

## Theme implementation

The design system's theming pattern is implemented as specified (`patterns/theming.md`):

- The theme is one attribute: `html[data-theme="light"]` or `html[data-theme="dark"]`. The
  generated `tokens.css` maps the same semantic roles to different values per theme and sets
  `color-scheme`, so native controls, scrollbars and form controls follow.
- **Before first paint**, an inline script in `<head>` (`src/layouts/BaseLayout.astro`) reads
  `localStorage.zld-theme`. A stored `light` or `dark` is applied; any other value or no value
  falls back to `prefers-color-scheme`. There is no flash of the wrong theme.
- **Switching:** the quiet icon button at the end of the top bar (`ThemeSwitcher.astro`) swaps the
  attribute, stores the choice under `zld-theme`, and updates its own `aria-label` to name the
  theme it will switch to next ("Switch to dark theme"). The icon mirrors the applied theme.
  CSS custom properties restyle the whole page; no component checks the theme.
- **System preference:** while the visitor has not made a choice, a `matchMedia` listener follows
  operating-system changes live. Once a choice is stored, the system preference no longer
  overrides it.
- **Without JavaScript:** the page renders the light theme (`:root`) and the switch is not shown,
  so no inert control is presented.
- Tailwind's `dark:` variant maps to `[data-theme='dark']` through `@custom-variant`.

Both themes are complete: the audit below runs every page in both themes, and the contrast test
checks every text and indicator pairing the site uses in both themes.

## Tailwind mapping

`src/styles/global.css` imports `tailwindcss`, then the three generated files, then adds only
aliases for roles the official mapping leaves unnamed (`--color-brand`, `--color-topbar`,
`--color-on-rail*`, `--font-farsi`, `--container-*`). Components use the official utilities
(`bg-canvas`, `bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `border-line-subtle`,
`border-line-strong`, `rounded-lg`, `shadow-raised`, `font-display`, `font-mono`, …) plus the
website's component classes, all built from `--zld-*` tokens. The breakpoints of the tokens equal
Tailwind's defaults (640/768/1024/1280px); a unit test fails if that ever changes.

**Spacing:** Tailwind's numeric utilities are multiples of 4px (`gap-4` = 16px = `space.16`,
`py-12` = 48px = `space.48`). The tokens name pixels; divide by four when translating.

**Upstream defect (workaround in place):** `@zoldoria/design` 0.1.0 maps `--color-link` to
`var(--zld-color-text-link)`, a token the build never emits (the roles are `text.link.default`
and `text.link.hover`). The generated export stays byte-identical, so `global.css` re-declares
`--color-link` with the correct token. `design-system.test.ts` tracks this and asks for the
workaround to be removed once a refreshed export no longer needs it.

## Components

| Design system specification                     | Website implementation                                                                                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button (primary, secondary, quiet; sizes md/lg) | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-quiet`, `.btn-lg` in `global.css`; the lantern glow on the primary action is applied by the dark theme only |
| Icon button                                     | `.icon-btn` + `ThemeSwitcher.astro`                                                                                                                         |
| Badge (accent, info, success, neutral)          | `.badge` + tone classes; `ProductStatusBadge.astro` maps lifecycle status to tone                                                                           |
| Card (default, interactive)                     | `.card`, `.card-interactive`; `ProductCard.astro`, contact and CTA panels                                                                                   |
| Alert in flow (info)                            | `.alert`; unreleased-product and translation notes, contact notice                                                                                          |
| Navigation bar                                  | `.nav-link`; `SiteHeader.astro`, `LanguageSwitcher.astro`                                                                                                   |
| Icon set (24-unit grid, 1.75 stroke)            | `Icon.astro`                                                                                                                                                |
| Container and section rhythm                    | `.container-page`, `.section`, `.prose`                                                                                                                     |
| Section heading                                 | `SectionHeading.astro`                                                                                                                                      |
| Wordmark (Bricolage Grotesque 700)              | `.wordmark`                                                                                                                                                 |

Rules followed throughout: semantic tokens only (no raw colors, font names or inline styles —
enforced by `no-raw-values.test.ts`), sentence-case labels, no all-caps eyebrows, one primary
action per view, the lantern glow only on the primary action at night, status never carried by
color alone, and `prefers-reduced-motion` respected.

## Updating the design system

Run in an environment with the private repository checked out and its dependencies installed:

```sh
cd zoldoria-design && pnpm install && pnpm build && pnpm test   # design repo: build + its own validation
cd ../zoldoria-website
pnpm sync:design-system ../zoldoria-design                     # runs the official build, token and contrast
                                                               # tests, then exports into src/design-system/
pnpm check && pnpm build && pnpm verify:dist && pnpm test:a11y  # website: adapt components if roles changed
```

The sync script refuses to export files without the generator's header and records the exact
source commit (from the checkout's `HEAD`, or `--commit <sha>` for exported copies). Commit the
regenerated files together with any component changes the new tokens require.

## Validation

| Check                                 | Where                       | What it guards                                                                                                                                                                                                                          |
| ------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Design repository `pnpm test`         | run by the sync script      | DTCG validity and 146 WCAG contrast pairings in both themes                                                                                                                                                                             |
| `pnpm sync:design-system … --check`   | authorized environment only | the committed export equals a fresh build of the recorded commit                                                                                                                                                                        |
| `pnpm test` → `design-system.test.ts` | every install               | file hashes match the manifest; generator headers and theme selectors intact; every `--zld-*` reference resolves; font packages pinned to the design system's versions and present in `node_modules`; breakpoints unchanged             |
| `pnpm test` → `contrast.test.ts`      | every install               | text ≥ 4.5:1 and boundaries/focus rings ≥ 3:1 for every pairing the site renders, in both themes; dark overrides every light color token; no raw color scales exported                                                                  |
| `pnpm test` → `no-raw-values.test.ts` | every install               | no hex/`rgb()` colors, literal font families, inline styles, raw Tailwind palette utilities or literal `z-index` outside the generated files                                                                                            |
| `pnpm verify:dist`                    | after every build           | the first-paint theme script precedes the stylesheet; theme switch with an accessible name, skip link and landmarks on every page; bundled font assets under the base path; no private-repository reference or token in the output      |
| `pnpm test:a11y`                      | after every build (CI)      | axe-core WCAG 2.2 A/AA on every page × theme × language at 1440, 820 and 390px; no horizontal scrolling at 320px; theme behavior in a real browser (stored choice beats the system preference, skip link, keyboard switch, persistence) |
| Visual review                         | before release              | screenshots in both languages and themes at desktop and phone widths                                                                                                                                                                    |

CI runs all of these except the two that need the private repository. `pnpm test:a11y` installs
Chromium in CI (`playwright install --with-deps chromium`); locally run
`pnpm exec playwright install chromium` once.

## Not yet available (owner-dependent assets)

- **Brand mark.** No approved logo asset exists yet. The site keeps the neutral text wordmark;
  the derived glyph in the design repository is a proposal awaiting approval and is not used.
  `public/favicon.svg` remains a neutral placeholder. When an approved asset exists, replace the
  favicon, add the mark to `SiteHeader.astro` next to the wordmark (the lockup slot is the
  `.wordmark` link) and to `ProductVisual.astro`; no restructuring is needed.
- **Social preview image.** No `og:image` is emitted because no approved artwork exists.
- **Product imagery.** Product JSON supports an optional `image` (served from
  `public/images/products/`); until artwork exists, product pages show a neutral lockup panel.
