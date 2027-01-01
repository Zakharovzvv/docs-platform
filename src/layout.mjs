import { escape } from "./data.mjs";
import { LABELS } from "../client/labels.mjs";
import { COPY, FEED, FILE, HELP, MENU, SEARCH, THEME } from "./icons.mjs";

const firstPage = (section) => section.groups[0]?.pages[0];
const current = (yes, kind = "page") => (yes ? ` aria-current="${kind}"` : "");

function sideMenu(sections, page) {
  // The whole menu is in the page for phones. On a computer only the open section is visible.
  return sections
    .map(
      (section) => `<section${section === page.section ? ' class="open"' : ""}>
<h2>${escape(section.title)}</h2>
${section.groups
  .map(
    ({ title, pages }) => {
      const items = `<ul>${pages.map((item) => `<li><a href="${item.url}"${current(item === page)}>${escape(item.label)}</a></li>`).join("")}</ul>`;
      return title ? `<details open><summary>${escape(title)}</summary>${items}</details>` : items;
    },
  )
  .join("")}</section>`,
    )
    .join("");
}

/** Links to the same page in the other languages of the site. */
const languages = (page) =>
  (page.editions ?? [])
    .filter(({ lang }) => lang !== page.lang)
    .map(({ lang, url }) => `<a class="language" href="${url}" hreflang="${lang}" lang="${lang}" title="${LABELS[lang].name}">${LABELS[lang].short}</a>`)
    .join("");

function header({ config, sections, page, logo, labels }) {
  return `<a class="skip" href="#content">${labels.skip}</a>
<header class="top"><div class="bar">
<button type="button" class="icon menu-open" aria-label="${labels.menu}" aria-expanded="false" aria-controls="menu">${MENU}</button>
<a class="brand" href="${config.home}" aria-label="${escape(config.title)}">${logo}<span>${escape(config.headerLabel)}</span></a>
<button type="button" class="search-open" data-search aria-label="${labels.search}">${SEARCH}<span>${labels.search}</span><kbd>⌘K</kbd></button>
<div class="tools">${languages(page)}<button type="button" class="icon" data-theme-switch aria-label="${labels.theme}">${THEME}</button>
${config.site ? `<a class="site" href="${config.site.href}">${escape(config.site.title)}</a>` : ""}</div>
</div>
<nav class="sections" aria-label="${labels.sections}">${sections
    .map((section) => `<a href="${firstPage(section)?.url ?? config.home}"${current(section === page.section, "true")}>${escape(section.title)}</a>`)
    .join("")}</nav></header>`;
}

const footer = (config) =>
  `<footer class="bottom"><p>${escape(config.owner ?? config.name)}</p>${(config.footer ?? [])
    .map(({ title, href }) => `<a href="${escape(href)}">${escape(title)}</a>`)
    .join("")}</footer>`;

// A closed site has no llms.txt for outside readers, so the line about it is only on open ones.
function help(config, labels) {
  const lines = [...(config.help ?? [])];
  if (config.index !== false) lines.push({ icon: "ai", text: labels.llms[0], title: labels.llms[1], href: `${config.home}llms.txt` });
  if (!lines.length) return "";
  return `<aside class="help" aria-label="${labels.help}"><ul>${lines
    .map(({ icon, text, title, href }) => {
      if (!HELP[icon]) throw new Error(`Неизвестный значок «${icon}» в help. Есть: ${Object.keys(HELP).join(", ")}`);
      return `<li>${HELP[icon]}<p>${escape(text)} <a href="${escape(href)}">${escape(title)}</a>.</p></li>`;
    })
    .join("")}</ul></aside>`;
}

function article({ config, page, body, labels }) {
  const contents = page.headings.filter(({ level }) => level === 2 || level === 3);
  const neighbour = (item, title, kind) =>
    item ? `<a class="${kind}" href="${item.url}"><small>${title}</small>${escape(item.title)}</a>` : "<span></span>";
  return `<main id="content" tabindex="-1"><article>
<p class="crumbs"><a href="${config.home}">${escape(config.headerLabel)}</a><a href="${firstPage(page.section).url}">${escape(page.section.title)}</a>${page.group?.title ? `<span>${escape(page.group.title)}</span>` : ""}</p>
<h1>${escape(page.heading)}</h1>
<p class="lead">${escape(page.description)}</p>
<div class="actions"><button type="button" data-copy-page="${page.source}">${COPY}<span>${labels.copyPage}</span></button><a href="${page.source}">${FILE}${labels.openMarkdown}</a>${page.feed ? `<a href="${page.feed}">${FEED}${labels.feed}</a>` : ""}</div>
${contents.length > 1 ? `<details class="contents-phone"><summary>${labels.contents}</summary>${list(contents)}</details>` : ""}
${page.changeSections?.length > 1 ? `<div class="change-filter" role="group" aria-label="${labels.filter}" data-change-filter="${escape(JSON.stringify(page.changeSections))}" hidden></div>` : ""}
${body}
</article>
<nav class="neighbours" aria-label="${labels.neighbours}">${neighbour(page.previous, labels.previous, "previous")}${neighbour(page.next, labels.next, "next")}</nav>
${help(config, labels)}</main>
<aside class="contents">${contents.length > 1 ? `<nav aria-label="${labels.contents}"><h2>${labels.contents}</h2>${list(contents)}</nav>` : ""}</aside>`;
}

const list = (contents) =>
  `<ul>${contents.map(({ id, text, level }) => `<li class="level-${level}"><a href="#${id}">${escape(text)}</a></li>`).join("")}</ul>`;

const alternates = (page, config) =>
  page.editions?.length > 1
    ? [...page.editions, { lang: "x-default", url: page.editions[0].url }].map(({ lang, url }) => `\n<link rel="alternate" hreflang="${lang}" href="${new URL(url, config.url).href}">`).join("")
    : "";

export function render({ config, sections, page, body, assets, logo }) {
  const labels = LABELS[config.lang];
  const home = page.home;
  const themeLinks = config.brand
    ? [config.site?.href, ...(config.help ?? []).filter(({ icon }) => icon === "support").map(({ href }) => href)].filter(Boolean)
    : [];
  const title = home ? config.title : `${page.title} · ${config.title}`;
  const address = new URL(page.url, config.url).href;
  return `<!doctype html>
<html lang="${config.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(page.description)}">
${config.index === false || page.missing ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${address}">${alternates(page, config)}`}
<meta property="og:type" content="article">
<meta property="og:title" content="${escape(home ? config.title : page.title)}">
<meta property="og:description" content="${escape(page.description)}">
${config.social ? `<meta property="og:image" content="${new URL(config.social, config.url).href}">` : ""}
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${config.favicon}">
<link rel="preload" href="${assets}/${config.brand ? "fonts/" : ""}inter-${config.lang === "ru" ? "cyrillic" : "latin"}-${config.brand ? "opsz" : "wght"}-normal.woff2" as="font" type="font/woff2" crossorigin>
${page.feed ? `<link rel="alternate" type="application/atom+xml" title="${escape(page.title)}" href="${page.feed}">\n` : ""}<link rel="stylesheet" href="${assets}/site.css">
<script src="${assets}/theme.js" data-theme-key="docs-theme" data-theme-links="${escape(themeLinks.join(" "))}"></script>
<script type="module" src="${assets}/app.js"></script>
</head>
<body class="${home ? "home" : page.missing ? "missing" : "page"}">
${header({ config, sections, page, logo, labels })}
<noscript><details class="offline-nav"><summary>${labels.pages}</summary><nav aria-label="${labels.pages}">${sideMenu(sections, page)}</nav></details></noscript>
<div class="shell">
<nav id="menu" class="side" aria-label="${labels.pages}">${sideMenu(sections, page)}</nav>
${home || page.missing ? `<main id="content" tabindex="-1"><article>${body}</article>${help(config, labels)}</main>` : article({ config, page, body, labels })}
</div>
${footer(config)}
<dialog class="search" aria-label="${labels.search}"><form method="dialog"><label>${SEARCH}<input type="search" placeholder="${labels.query}" aria-label="${labels.query}" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="found"></label><button class="close">${labels.close}</button></form><div id="found" role="listbox" aria-label="${labels.found}"></div><p class="state" role="status"></p></dialog>
<dialog class="zoom" aria-label="${labels.image}"><img alt=""></dialog>
</body>
</html>
`;
}
