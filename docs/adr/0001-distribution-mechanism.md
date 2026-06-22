# ADR 0001 — Distribution mechanism

- Status: Accepted
- Date: 2026-06-22

## Context

Five separate private repositories consume the documentation engine. We needed to
decide how those repos depend on `@promtech/docs-platform`. The options:

1. **Git dependency pinned to a tag** — `github:promtechAdmin/docs-platform#vX.Y.Z`.
2. **GitHub Packages (private npm registry)** — `npm publish`, semver ranges.
3. **Git submodule** — vendored source, build from source per repo.

## Decision

Use a **git dependency pinned to a tag**, and author the package to be
**publish-ready** so a later move to GitHub Packages is a one-line change.

## Rationale

- Five separate private repos + a small team. GitHub Packages would give strict
  semver, but at the cost of `.npmrc` + `NODE_AUTH_TOKEN` in every repo and every
  CI pipeline — a standing maintenance tax.
- A git tag gives real version pinning with zero registry/auth friction and works
  with pnpm out of the box (pnpm clones the tag and runs the package's `prepare`
  build).
- Authoring the package with proper `exports`, `files` and a `prepare` build keeps
  the door open: switching to GitHub Packages later only changes the dependency
  string in each consumer, not the package.
- A submodule was rejected: clunky DX, manual `submodule update`, and every repo
  rebuilding the engine from source.

## Consequences

- Releases are cut by tagging `vX.Y.Z`; consumers bump the `#vX.Y.Z` ref to adopt.
- Version ranges (`^`) are not available; adoption is explicit per consumer, which
  is acceptable (and arguably safer) for a small set of repos.
- Because pnpm runs `prepare` for git deps, the package must build cleanly from a
  fresh clone with only its declared dependencies. Heavy Docusaurus packages are
  **peer dependencies**, resolved from the consumer, to avoid duplicate-instance
  conflicts.

## Local development note

For local verification before a tag exists, link the package via a packed tarball
(`pnpm pack` → `file:…tgz`). A tarball install mirrors a real registry/git install
(only `dependencies` installed; peers resolved from the consumer), which a bare
`link:` to the working tree does **not** — `link:` exposes the platform's own
`@docusaurus/*` dev install and triggers duplicate-instance validation errors.
