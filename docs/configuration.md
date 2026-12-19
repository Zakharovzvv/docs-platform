# Configuration

The config is a module with a default export. Paths are relative to it.

| Option | Meaning |
| --- | --- |
| `name`, `title` | Name of the product and of the site |
| `url` | Address of the site, used in the sitemap and in `llms.txt` |
| `lang` | Main language of the site, `ru` by default. The reader has texts in `ru` and `en`, see `client/labels.mjs` |
| `translations` | The same site in other languages, see below |
| `content` | Folder with pages. `index.md` is the home page |
| `base` | Prefix of the other pages, for example `/docs/` |
| `static` | Folders copied to the root of the site |
| `out` | Folder for the result. It is replaced on every build |
| `menu` | Up to five sections, see below |
| `logo` | SVG file placed into the header. Shapes with `data-ink` become white in the dark theme |
| `favicon`, `social` | Addresses of the icon and of the picture for links |
| `accent` | `{ light, dark }`, one colour for links and the current page |
| `site` | `{ title, href }`, a link in the header |
| `help` | List of `{ icon, text, title, href }` under every page. Icons: `support`, `talk`, `learn`, `news`, `ai`. An open site also gets a link to `llms.txt` |
| `owner`, `footer` | Name and links in the footer |
| `forbidden` | Regular expressions that must not match any published file |
| `paragraph` | The longest allowed paragraph, list item or table cell, in characters. A longer one stops the build. No limit by default |
| `index` | `false` closes the site for search engines |
| `diagrams` | Folder with drawn diagrams, `diagrams` by default |

## Translations

```js
translations: [
  { lang: "en", title: "Product documentation", content: "docs-en", menuTitles: { Начало: "Start", Задачи: "Tasks" } },
],
```

Pages of a translation have the same file names in their own folder and open under `/en/`. Addresses of the main
language do not change. The menu is taken from the main language, `menuTitles` gives the names of its sections and groups.
A translation may replace `name`, `site`, `help`, `footer`, `owner` and `social`. Everything else is shared.

The header gets a link to the same page in the other language. The build stops if a page or a menu title has no pair.

## Menu

```js
menu: [
  { title: "Start", pages: ["start/index", { title: "How it works", pages: ["concepts/index"] }] },
]
```

A page is written as its path without `.md`. Every page is in the menu exactly once.

## Forbidden words

Use `forbidden` on a public site to keep out names of customers, inner addresses and parts of the
infrastructure. The check reads the result: pages, Markdown copies, the search index and data files.
It does not read text on pictures, so look at them yourself.
