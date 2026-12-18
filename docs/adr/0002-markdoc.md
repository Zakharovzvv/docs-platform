# 0002. Markdoc and own reader

Status: accepted, 2026-12-18. Replaces the Docusaurus theme of version 1.

## Context

Docusaurus brought React, webpack and about a thousand packages to show text. Its appearance could be changed
only by overriding internal components, and pages could contain any code (MDX). Broken links were reported as warnings.
Diagrams were drawn by a public server that received their source.

## Decision

Parse pages with Markdoc and render them with our own small reader. Markdoc gives a closed list of tags and
reports unknown ones. The reader is plain HTML, CSS and one script.

Docs stay in product repositories. Developers and support change them together with the product, and the site is
built from the same commit.

## Considered

- **Docusaurus with a new theme.** Keeps the weight and MDX.
- **Hosted services (Mintlify, GitBook).** Content and traffic leave our servers, design is limited.
- **A wiki as the source.** Pages lose the connection with the version of the product.

## Consequences

- Four dependencies instead of about a thousand. A site of forty pages is built in seconds.
- New page elements are added here, not in a product.
- Projects move one at a time. Version 1 stays available by its tag.
