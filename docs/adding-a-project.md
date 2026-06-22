# Adding a project to the platform

Steps to migrate an existing copy-pasted docs-site (or scaffold a new one) onto
`@promtech/docs-platform`.

## 1. Add the dependency

```jsonc
// <docs-site>/package.json
{
  "dependencies": {
    "@promtech/docs-platform": "github:promtechAdmin/docs-platform#v1.0.1"
  }
}
```

Remove the now platform-provided dependencies from the docs-site:
`@akebifiky/remark-simple-plantuml`, `@easyops-cn/docusaurus-search-local`,
`rehype-katex`, `remark-math`, `lucide-react`, `mark.js`, `buffer`.

Keep what the project still imports directly: `@docusaurus/*` (core, preset,
plugin-content-docs, theme-common), `react`, `react-dom`, plus page-specific deps
such as `swagger-ui-react`.

Add `@docusaurus/theme-classic` as a **devDependency** and a one-line type
reference so `@theme/*` augmentations (e.g. `Layout`'s `title`/`description` props
used by landing/API pages) resolve under `tsc`. Previously these arrived
transitively through the swizzled `src/theme` components that the platform now
owns:

```ts
// src/docusaurus-theme.d.ts
/// <reference types="@docusaurus/theme-classic" />
```

## 2. Replace `docusaurus.config.ts`

Call `createDocsConfig` with the project's branding, navbars and help links. See
finfam's config for a complete reference and [`configuration.md`](configuration.md)
for every option.

## 3. Replace `sidebars.ts`

```ts
import { createSidebars } from '@promtech/docs-platform';
export default createSidebars({
  public: { folders: [/* top-level public folders */] },
  internal: { overview: {/* … */}, folders: [/* handbook folders */] },
});
```

## 4. Delete the duplicated engine

Remove from the docs-site:

- `src/theme/**` (feedback footer, navbar logo, paginator),
- `src/search/**` (proxied-generated shims, focus-search),
- `src/css/custom.css` if it only carried the shared base (otherwise keep the
  brand-specific parts and pass them via `customCss`),
- `scripts/sync-changelog.mjs`.

## 5. Thin `prepare-dev` wrapper

```js
import path from 'path';
import { fileURLToPath } from 'url';
import { prepareDev } from '@promtech/docs-platform/scripts/prepareDev.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsSiteRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(docsSiteRoot, /* '..' or '../../..' per layout */);

await prepareDev({
  docsSiteRoot,
  repositoryRoot,
  sourcePath: path.join(repositoryRoot, 'CHANGELOG.md'),
  targetPath: path.join(docsSiteRoot, 'internal-handbook/release/changelog.mdx'),
});
```

The `repositoryRoot` depth differs by layout: `../../..` for
`packages/apps/docs-site`, `..` for a root-level `docs-site/`.

## 6. Verify

```bash
pnpm --filter <docs-site> build           # public
pnpm --filter <docs-site> build:internal  # internal (if the project has a handbook)
```

Both must succeed with non-empty `build/public` and `build/internal`.

## Per-project notes

- **Layouts differ:** finfam/textoria live under `packages/apps/docs-site`;
  biobank/integralink-* live in a root-level `docs-site/`. Only the
  `repositoryRoot`/link depth changes.
- **Workspace vs not:** integralink-engine and integralink-burdenko are not pnpm
  workspaces; install the dependency directly in the docs-site.
- **Brand CSS:** until brand tokens are split out of the base CSS, projects that
  need a distinct palette pass an override via `customCss`.
