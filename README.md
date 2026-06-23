# @promtech/docs-platform

Shared Docusaurus documentation engine for promtech products (finfam/Alvori,
biobank, textoria, integralink-engine, integralink-burdenko, …).

It extracts the documentation engine that each product previously copy-pasted —
the public/internal `BUILD_TARGET` split, the local search proxy, the feedback
footer, the "Ask AI" navbar control, the changelog sync and the base theme — into
one versioned package. Each product keeps only its **content**, **branding** and a
small **options object**; the engine lives here.

> Human-facing documentation philosophy follows each consuming repo (e.g. finfam
> docs are Russian-only). This README and the `docs/` here are engineering docs in
> English.

## Why two documentation sites per product (and why this package)

Every product publishes two documentation surfaces from one content repo:

- **Public help center** — end-user docs, indexed, served on `docs.<product>`.
- **Internal handbook** — requirements, ADRs, runbooks, traceability; served on
  `handbook.<product>` behind access control (Cloudflare Access).

Splitting external vs internal docs is a deliberate best practice: different
audience, different security boundary, different release cadence. Before this
package, that split was reimplemented per repo with `isInternalBuild` ternaries
duplicated everywhere. This package makes the split a parameter, not a fork.

See [`docs/architecture.md`](docs/architecture.md) for the full rationale and the
target topology.

## What the platform owns vs what the project owns

| Owned by the platform                         | Owned by each project                         |
| --------------------------------------------- | --------------------------------------------- |
| Docusaurus config factory (`createDocsConfig`)| Content (`docs/`, `internal-handbook/`)       |
| Sidebar factory (`createSidebars`)            | Branding, navbars, titles, URLs (the options) |
| Search proxy plugin + focus-search client     | Landing pages (`index`, `api`, …)             |
| Feedback footer, navbar logo, paginator       | Optional brand CSS override                   |
| Base theme CSS                                | API spec files / Swagger page                 |
| `syncChangelog` / `prepareDev` scripts        | Per-repo paths passed into those scripts      |

## Installation (consumer)

Consumers depend on a **git tag** (see the distribution ADR in
[`docs/adr/0001-distribution-mechanism.md`](docs/adr/0001-distribution-mechanism.md)):

```jsonc
// packages/apps/docs-site/package.json
{
  "dependencies": {
    "@promtech/docs-platform": "git+https://github.com/promtechAdmin/docs-platform.git#v1.0.1"
  }
}
```

The package is also publish-ready, so moving to a private npm registry
(GitHub Packages) later is a one-line dependency change.

## Usage

```ts
// docusaurus.config.ts
import type { Config } from '@docusaurus/types';
import { createDocsConfig, type DocsNavbarItem } from '@promtech/docs-platform';

const config: Config = createDocsConfig({
  url: 'https://docs.alvori.app',
  organizationName: 'promtechAdmin',
  projectName: 'finfam',
  public: {
    path: 'docs',
    routeBasePath: '/docs',
    title: 'Alvori Docs',
    tagline: 'Публичная документация',
    navbar: [/* left navbar items */],
  },
  internal: {
    path: 'internal-handbook',
    routeBasePath: '/handbook',
    title: 'Внутренний справочник Alvori',
    tagline: 'Внутренние материалы',
    navbar: [/* left navbar items */],
  },
});

export default config;
```

```ts
// sidebars.ts
import { createSidebars } from '@promtech/docs-platform';

export default createSidebars({
  public: { folders: ['users', 'money', 'debts'] },
  internal: {
    overview: { docId: 'index', label: 'Обзор', sidebarId: 'handbookOverviewSidebar' },
    folders: ['product', 'requirements', 'design'],
  },
});
```

The active target is selected by `process.env.BUILD_TARGET` (`public` | `internal`).

A full reference of options lives in [`docs/configuration.md`](docs/configuration.md);
the step-by-step onboarding for a new repo is in
[`docs/adding-a-project.md`](docs/adding-a-project.md).

## Exports

| Entry                                         | Purpose                                  |
| --------------------------------------------- | ---------------------------------------- |
| `@promtech/docs-platform`                     | `createDocsConfig`, `createSidebars`, types |
| `@promtech/docs-platform/plugin`              | The platform Docusaurus plugin (auto-added by the factory) |
| `@promtech/docs-platform/css/base.css`        | Base theme CSS (auto-added by the factory) |
| `@promtech/docs-platform/scripts/prepareDev.mjs`  | Changelog sync + cache clear         |
| `@promtech/docs-platform/scripts/syncChangelog.mjs` | Changelog → MDX renderer          |

## Development

```bash
pnpm install      # installs deps (no build is run on install)
pnpm build        # tsc (node entrypoints) + babel (theme + search) → lib/
pnpm type-check
```

Node-side entry points (`createDocsConfig`, `createSidebars`, `plugin`, types) are
compiled to `lib/*.js` with tsc. Theme components and the search-client modules are
**pre-compiled** to CommonJS in `lib/theme` / `lib/search` with babel (like
`@docusaurus/theme-classic`), because the consumer's Docusaurus does not transpile
files inside `node_modules`. CSS ships as-is.

### `lib/` is committed (prebuilt distribution)

Consumers install this package as a **git dependency**. To avoid making every
consumer (and its CI) build the engine from source — which also exposes the
consumer's supply-chain policies to this package's build toolchain — the compiled
`lib/` is committed and there is **no `prepare` build on install**. The build runs
on `prepack` (for an eventual `npm publish`) and must be run-and-committed at
release time.

## Releasing

1. Land changes on `main`.
2. Bump `version` in `package.json`.
3. **Rebuild and commit the output:** `pnpm build && git add lib && git commit`.
4. Tag: `git tag vX.Y.Z && git push origin main vX.Y.Z`.
5. Bump the `#vX.Y.Z` ref in each consumer that should adopt the release.
