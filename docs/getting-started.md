# Getting started

## Consuming the platform

1. Add the dependency (git tag) and remove the engine deps it replaces — see
   [`adding-a-project.md`](adding-a-project.md).
2. Write `docusaurus.config.ts` with `createDocsConfig` and `sidebars.ts` with
   `createSidebars`.
3. Keep your content (`docs/`, `internal-handbook/`), landing pages and any API
   spec files.
4. Build:
   ```bash
   pnpm --filter <docs-site> build           # public  → build/public
   pnpm --filter <docs-site> build:internal  # internal → build/internal
   ```

The reference implementation is **finfam** (`packages/apps/docs-site`).

## Developing the platform itself

```bash
git clone git@github.com:promtechAdmin/docs-platform.git
cd docs-platform
pnpm install          # installs deps (no build runs on install)
pnpm build            # tsc (node entrypoints) + babel (theme + search → lib/)
pnpm type-check
# lib/ is committed; rebuild and commit it at release time (see README → Releasing)
```

### Build layout

| Source                     | Output                  | Compiled by | Consumed via |
| -------------------------- | ----------------------- | ----------- | ------------ |
| `src/{index,createDocsConfig,createSidebars,plugin,types}.ts` | `lib/*.js` (+ `.d.ts`) | tsc (CJS) | package main |
| `src/theme/**`             | `lib/theme/**`          | babel (CJS) | `getThemePath()` |
| `src/search/**`            | `lib/search/**`         | babel (CJS) | `getClientModules()` + webpack aliases |
| `src/css/base.css`         | shipped as-is           | —           | `theme.customCss` |

Theme + client modules are pre-compiled (like `@docusaurus/theme-classic`) because
the consumer's Docusaurus does not transpile files inside `node_modules`.

### Verifying a change against a consumer locally

```bash
pnpm pack                                   # → promtech-docs-platform-X.Y.Z.tgz
# in the consumer docs-site/package.json:
#   "@promtech/docs-platform": "file:/abs/path/to/...X.Y.Z.tgz"
pnpm install && pnpm --filter <docs-site> build
```

Use a packed tarball, not `link:` — a tarball install reproduces the real
dependency resolution (peers from the consumer, no duplicate Docusaurus instance).
