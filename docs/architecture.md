# Documentation platform — architecture

This document explains why promtech products run two documentation sites, why the
shared engine exists, and how the pieces fit together.

## The problem this solves

Each product (finfam/Alvori, biobank, textoria, integralink-engine,
integralink-burdenko) shipped a Docusaurus documentation site. Inspection showed
all five were copy-paste forks of the same setup:

- the same public/internal `BUILD_TARGET` switch with `isInternalBuild` ternaries;
- the same plugins (`@easyops-cn/docusaurus-search-local`, PlantUML, KaTeX, math);
- the same custom search proxy (webpack aliases + proxied-generated shims);
- the same feedback footer, "Ask AI" navbar control and base theme CSS;
- the same changelog-sync script.

Duplication like this means every fix and every improvement must be re-applied
five times, and the sites drift apart. The engine is not product-specific, so it
should be a dependency, not a fork.

## Two documentation surfaces per product

Splitting **external** from **internal** documentation is a deliberate best
practice, for three independent reasons:

1. **Audience & voice** — end users need task-oriented "how do I…" docs; the team
   needs requirements, ADRs, traceability and runbooks.
2. **Security boundary** — internal requirements, architecture and runbooks must
   not be publicly indexed.
3. **Lifecycle** — public docs ship with the product; internal docs change with
   every PR.

So each product has two **build targets** from one content repo:

- **public** → content `docs/`, mounted at `/docs`, served on `docs.<product>`;
- **internal** → content `internal-handbook/`, mounted at `/handbook`, served on
  `handbook.<product>` **behind access control**.

This is a parameter (`BUILD_TARGET`), not a second project. `createDocsConfig`
selects the surface; both targets are produced from the same package by two build
commands and shipped as two static images.

## Target topology

```
                ┌─────────────────────────────┐
                │   @promtech/docs-platform    │   config factory · theme ·
                │   (this repo, versioned)     │   plugins · scripts · base css
                └──────────────┬──────────────┘
                  imported by each product repo
        ┌──────────────┬───────┴───────┬──────────────┐
     finfam        biobank        textoria      integralink-*
   docs/ + handbook/   (each: content + options + landing pages)
        └──────────────┴───────┬───────┴──────────────┘
                two build targets per repo
            ┌───────────────────┴───────────────────┐
     Public help center                     Internal handbook
   docs.<product> · indexed            handbook.<product> · Cloudflare Access
```

## What lives where

- **Engine (this package):** `createDocsConfig`, `createSidebars`, the platform
  Docusaurus plugin (theme path + client modules + search-proxy webpack wiring),
  the feedback footer / navbar logo / paginator theme overrides, base CSS, and the
  `syncChangelog` / `prepareDev` scripts.
- **Project:** content folders, the options object (URL, org, project, navbars,
  help links, feedback endpoint), landing pages (`index`, `api`), optional brand
  CSS, and API spec files.

## How the engine is delivered to consumers

Consumers depend on a **git tag** of this repo
(`github:promtechAdmin/docs-platform#vX.Y.Z`). The package is authored to be
publish-ready (proper `exports`, `files`, `prepare` build), so a later move to a
private npm registry (GitHub Packages) is a one-line change per consumer. The
reasoning is recorded in
[`adr/0001-distribution-mechanism.md`](adr/0001-distribution-mechanism.md).

The package ships **prebuilt**: node-side entry points are compiled to `lib/*.js`
with tsc, and theme components + search-client modules are pre-compiled to
CommonJS in `lib/theme` / `lib/search` with babel (the consumer's Docusaurus does
not transpile files inside `node_modules`). The platform plugin points Docusaurus
at the compiled theme/search via `getThemePath`, `getClientModules` and webpack
aliases; CSS ships as-is. `lib/` is committed and there is **no `prepare` build on
install**, so a consumer (and its CI) never builds the engine from source — which
also keeps the consumer's supply-chain policies away from this package's build
toolchain. Because `@docusaurus/*` are **peer dependencies**, the consumer's single
Docusaurus instance is shared (no duplicate-instance/validation conflicts).

## Internal handbook access control (design)

The internal target must not be publicly reachable. The intended deployment:

- build the internal target to its own static image (`build:internal`);
- serve it on `handbook.<product>`;
- put **Cloudflare Access** (Zero Trust) in front of that hostname, reusing the
  same access tooling the product app already uses.

Wiring each product's internal site behind Cloudflare Access is tracked per repo
as a follow-up; this package makes the internal target a first-class, separately
deployable artifact so that gating it is a deployment concern, not a code fork.

## Migration status

- **Session 1:** platform built from finfam; finfam migrated as the reference
  consumer; both targets verified to build.
- **Next:** biobank, textoria, integralink-engine, integralink-burdenko — each on
  its own branch/PR following [`adding-a-project.md`](adding-a-project.md).
