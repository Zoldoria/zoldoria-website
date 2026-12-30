# Design System Integration Guide

The official Zoldoria design system is produced in [`zoldoria-design`](https://github.com/Zoldoria/zoldoria-design) (visual identity, tokens, components, UX standards). Until it publishes stable tokens, this website runs on an intentionally neutral **placeholder** layer. This document describes how to swap that layer for the real one with minimal churn.

## Principles

1. **Do not invent the brand.** No brand colors, typography, logos or icon sets are decided in this repository. Every visual value is a temporary stand-in.
2. **One seam.** All placeholder values live in one file (`src/styles/tokens.css`) and reach components only through the Tailwind bridge in `src/styles/global.css`.
3. **Semantic names only.** Templates use semantic utilities (`bg-surface`, `text-fg-muted`, `border-border`, `text-link`, `rounded-md`) and never raw Tailwind palette colors (`bg-slate-900`, `text-[#111]`) or inline styles.
4. **Structure over skin.** The components here (`SiteHeader`, `SiteFooter`, `ProductCard`, `ProductStatusBadge`, …) define semantics, landmarks and data hooks (`data-status`, `data-theme-toggle`). Visual treatment is layered on later.

## Integration points

- **Color, typography, radius, spacing** — today: CSS custom properties (`--zw-*`) in `src/styles/tokens.css`, light and `.dark`. Replace the file contents with the official tokens; keep the variable names or update the `@theme inline` mapping in `global.css`.
- **Tailwind theme** — today: the `@theme inline` block in `src/styles/global.css`. Edit only the mapping.
- **Dark mode** — today: a `.dark` class on `<html>`, set by the inline scripts in `BaseLayout.astro`. Align `@custom-variant dark` and the two scripts with the official mechanism (class, `data-theme`, or `prefers-color-scheme`).
- **Logo and brand mark** — today: a text wordmark in `SiteHeader.astro` and a placeholder `public/favicon.svg`. Add the official assets and update the header and `Head.astro`.
- **Icons** — today: two inline SVGs (sun/moon) in `ThemeSwitcher.astro`. Swap them or use the design system's icon component.
- **Components** (buttons, inputs, cards) — today: minimal `.cta` and `.status-badge` classes in `global.css`. Replace them with design-system components while keeping the markup semantics (`aria-*`, landmarks, `data-*` hooks).
- **Status colors** — today: a neutral badge carrying `data-status="coming-soon|in-development|available|discontinued"`. Style the `[data-status]` selectors with the official semantic tokens.
- **Social preview image** — today: none (`og:image` is not emitted). Add the official artwork and emit `og:image` / `twitter:image` in `Head.astro`.
- **Fonts** — today: system font stacks (`--zw-font-sans`, `--zw-font-mono`). Self-host the official typefaces and update `@font-face` and the font tokens.

## How to integrate, step by step

1. **Export tokens** from `zoldoria-design` as CSS custom properties for light and dark themes.
2. **Replace `src/styles/tokens.css`** with the exported values, keeping (or renaming) the semantic variables used by `global.css`.
3. **Adjust the `@theme inline` block** so Tailwind's semantic utilities resolve to the new variables. Add new semantic utilities (e.g. `--color-accent`) as the design system defines them.
4. **Run the guard rails.** `pnpm test` includes a contrast test over `tokens.css` (WCAG 2.2 AA: text ≥ 4.5:1, UI outlines and focus ≥ 3:1 in both themes). Fix token pairings before proceeding.
5. **Align the dark-mode mechanism** with the design system (`@custom-variant dark` and the inline scripts in `BaseLayout.astro`).
6. **Swap components and assets** (logo, icons, buttons). Keep the existing semantics: landmarks, `aria-*` attributes, the skip link and `data-*` hooks.
7. **Verify** with `pnpm check`, `pnpm build`, `pnpm verify:dist`, and a manual pass over light/dark themes, LTR/RTL pages and keyboard navigation.

## Rules for contributors (until integration is complete)

- Do not add new raw color, font or spacing literals to components. Add a `--zw-*` token in `tokens.css` and a mapping in `global.css` instead, and document it as temporary.
- Do not introduce a component library, CSS framework, or icon package "to hold the place". The placeholder is CSS variables plus a handful of Tailwind utilities on purpose.
- Do not create brand artwork. If an asset is required for a feature, use a neutral placeholder and label it as such in a comment.
- Keep the placeholder layer _replaceable_: if a change would make the official tokens harder to drop in, do not make it.
