# @promtech/docs-platform

Turns a folder of Markdown into a documentation site. Each product keeps its pages in its own
repository and builds an independent static site. The package holds the reader: design, search,
checks, and server settings.

- Pages are Markdown with [Markdoc](https://markdoc.dev) tags, the format Stripe made for its docs.
- The result is plain HTML. One stylesheet, one script, no framework in the browser.
- The site makes no requests to other hosts. Fonts, search and diagrams are local.
- The build stops on a broken link, a missing picture, a page outside the menu or a forbidden word.

## Start a site

```bash
pnpm add "git+https://github.com/promtechAdmin/docs-platform.git#v2.0.0"
```

```js
// docs.config.mjs
export default {
  name: "Product",
  title: "Product documentation",
  url: "https://docs.example.com",
  content: "docs",
  base: "/docs/",
  static: ["public"],
  out: "build/public",
  favicon: "/favicon.svg",
  menu: [{ title: "Start", pages: ["start/index"] }],
};
```

`docs/index.md` is the home page. Every page needs `title` and `description`.

```bash
docs-platform dev docs.config.mjs --port 3000   # reloads the page after each change
docs-platform build docs.config.mjs             # several configs may be given
docs-platform diagrams docs.config.mjs          # draws PlantUML, needs plantuml on the computer
```

## Documentation

- [Writing pages](docs/writing.md): tags, pictures, diagrams, links.
- [Configuration](docs/configuration.md): every option of the config.
- [Publishing](docs/adding-a-project.md): package scripts and the image.
- [Architecture](docs/architecture.md): how a build works and why it is made this way.

## Development

```bash
pnpm install
pnpm test
```

There is no build step: Node runs the sources and the browser gets the files from `client/` as they are.

To release, change `version` in `package.json`, merge to `main` and push the tag `vX.Y.Z`.
Projects choose the tag themselves. Version 1 was a Docusaurus theme; its tags stay available.
