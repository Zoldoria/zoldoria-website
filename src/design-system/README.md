# Exported design system

Generated artifacts of the official Zoldoria design system, exported from the private
repository `Zoldoria/zoldoria-design` by [`scripts/sync-design-system.mjs`](../../scripts/sync-design-system.mjs).

| File            | Source in the design repository | Treatment                                                                 |
| --------------- | ------------------------------- | ------------------------------------------------------------------------- |
| `tokens.css`    | `dist/tokens.css`               | verbatim copy                                                             |
| `tailwind.css`  | `dist/tailwind.css`             | verbatim copy (official Tailwind v4 `@theme inline` mapping)              |
| `fonts.css`     | `showcase/assets/fonts.css`     | font URLs rewritten to the public `@fontsource-variable/*` npm packages   |
| `manifest.json` | —                               | name, version, source commit, SHA-256 of each file, font package versions |

**Do not edit these files.** `src/design-system/*.test.ts` verifies every file against the hash in
`manifest.json`, so a hand-made change fails `pnpm test`. To update them, run the sync script in an
environment that has the private repository checked out:

```sh
pnpm sync:design-system ../zoldoria-design            # export from a checkout (git commit is read automatically)
pnpm sync:design-system ../zoldoria-design --check    # verify the committed export is up to date
```

The public CI of this repository never needs access to the private repository: the export is
committed, the fonts come from public npm packages, and `pnpm install --frozen-lockfile` is the
only network access the build requires. The full story is in
[`docs/design-system-integration.md`](../../docs/design-system-integration.md).
