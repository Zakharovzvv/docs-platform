# Architecture

```
project repository                    this package
  docs/*.md ─────────┐
  docs.config.mjs ───┼─► src/build.mjs ─► static files ─► nginx
  static files ──────┘     ▲
                           └ client/: styles, script, search
```

## One build

1. `build.mjs` reads the config, pages and files.
2. `menu.mjs` puts pages into sections and finds neighbours.
3. `markdown.mjs` parses a page with Markdoc and turns it into HTML. Links and pictures are collected and checked.
4. `layout.mjs` adds the header, menu, contents and footer.
5. Pages, Markdown copies, `llms.txt`, the sitemap and the search index are written.
6. The result is read again for forbidden words and requests to other hosts. If anything is found, it is removed.

All problems are reported together, so one run is enough to see them.

## Search

The index is a JSON list of page sections, one for each language, loaded on the first use. `client/search.mjs` cuts
endings of Russian (Snowball) and English words, accepts a beginning of a word, one wrong letter and the wrong keyboard layout.
Everything happens in the browser.

## Cache

Styles, scripts, fonts and the index are in `/_docs/<hash>/`. A new build changes the address, so these files
are cached for a year and pages are always checked.

## Decisions

- [0001. Distribution through git tags](adr/0001-distribution-mechanism.md)
- [0002. Markdoc and own reader](adr/0002-markdoc.md)
