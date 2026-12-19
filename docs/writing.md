# Writing pages

A page is Markdown with a title and a description:

```markdown
---
title: Place a tube
label: Placement
description: Choose a cell and confirm the action.
---

1. Open **Storage**.
2. Choose a free cell.
```

`label` is an optional short name for the menu. The title is shown as the heading, so the text starts below it.

## Links

Link to a file: `[storage](../storage/index.md#cells)`. The build turns it into an address and checks that
the page and the heading exist. Addresses of headings follow the rule of GitHub.

## Pictures

Put files into a `static` folder of the config and use the address from its root:
`![What is on the picture](/screens/box.webp "Optional caption")`.

A page in another language needs its own pictures, for example `/screens/en/box.webp`.

If the same folder has `dark/box.webp`, the reader sees it in the dark theme.
Pictures open in full size on a click. Files from other sites are refused.

## Tags

| Tag | Result |
| --- | --- |
| `{% callout type="warning" title="Title" %}Text{% /callout %}` | A note. Types: `note`, `tip`, `warning` |
| `{% cards %}{% card title="Title" href="page.md" %}Text{% /card %}{% /cards %}` | A grid of links |
| `{% hero title="Title" art="/art.svg" %}First paragraph, then links{% /hero %}` | The top of the home page with the search and an SVG drawing |
| `{% drawing src="/way.svg" narrow="/way-narrow.svg" alt="What is drawn" caption="" /%}` | An SVG drawing inside the page. `narrow` is an optional layout for phones |
| `{% showcase %}{% scene title="" image="" alt="" href="" link="" %}Text{% /scene %}{% /showcase %}` | Numbered steps on the left, a screen of the product on the right |
| `{% columns %}{% column title="Title" href="page.md" %}List{% /column %}{% /columns %}` | Lists of links in three columns |
| `{% br /%}` | A line break in a table cell |
| `{% csv src="/data.csv" /%}` | A table from a CSV file |
| `{% openapi src="/api.yaml" /%}` | The list of operations from an OpenAPI file |

A tag that is not in the list stops the build.

The drawings of `hero` and `drawing` become a part of the page. Give their classes their own prefix, for example `art-`, so they do not
meet the styles of the page. They may use its colours, such as `var(--link)`, and follow the dark theme with `:root[data-theme="dark"]`.

## Diagrams

````markdown
```plantuml Path of a tube
@startuml
A -> B
@enduml
```
````

Run `docs-platform diagrams` and commit the SVG it writes. The file name depends on the source,
so a changed diagram that was not drawn again stops the build. The source is never sent anywhere.
