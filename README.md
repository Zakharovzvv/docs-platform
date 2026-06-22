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
    "@promtech/docs-platform": "github:promtechAdmin/docs-platform#v1.0.0"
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
pnpm install      # installs deps and builds (prepare → tsc)
pnpm build        # tsc -p tsconfig.build.json → lib/
pnpm type-check
```

Node-side entry points (`createDocsConfig`, `createSidebars`, `plugin`, types) are
compiled to `lib/`. Theme components, search-client modules and CSS ship as source
under `src/` and are compiled by the **consumer's** Docusaurus build (referenced via
the plugin's `getThemePath` / `getClientModules` and webpack aliases).

## Releasing

1. Land changes on `main`, bump `version` in `package.json`.
2. Tag: `git tag vX.Y.Z && git push origin vX.Y.Z`.
3. Bump the `#vX.Y.Z` ref in each consumer that should adopt the release.
