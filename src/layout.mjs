import { escape } from "./data.mjs";

const icon = (path, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const SEARCH = icon('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>');
const MENU = icon('<path d="M4 7h16M4 12h16M4 17h16"/>', 20);
const THEME = icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor"/>');
const COPY = icon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', 16);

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
    (group) => `${group.title ? `<h3>${escape(group.title)}</h3>` : ""}<ul>${group.pages
      .map((item) => `<li><a href="${item.url}"${current(item === page)}>${escape(item.label)}</a></li>`)
      .join("")}</ul>`,
  )
  .join("")}</section>`,
    )
    .join("");
}

function header({ config, sections, page, logo }) {
  return `<a class="skip" href="#content">К содержанию</a>
<header class="top"><div class="bar">
<button type="button" class="icon menu-open" aria-label="Меню" aria-expanded="false" aria-controls="menu">${MENU}</button>
<a class="brand" href="/" aria-label="${escape(config.title)}">${logo}<span>Документация</span></a>
<nav class="sections" aria-label="Разделы">${sections
    .map((section) => `<a href="${firstPage(section)?.url ?? "/"}"${current(section === page.section, "true")}>${escape(section.title)}</a>`)
    .join("")}</nav>
<button type="button" class="search-open" data-search aria-label="Поиск">${SEARCH}<span>Поиск</span><kbd>⌘K</kbd></button>
<button type="button" class="icon" data-theme-switch aria-label="Сменить тему">${THEME}</button>
${config.site ? `<a class="site" href="${config.site.href}">${escape(config.site.title)}</a>` : ""}
</div></header>`;
}

const footer = (config) =>
  `<footer class="bottom"><p>${escape(config.owner ?? config.name)}</p>${(config.footer ?? [])
    .map(({ title, href }) => `<a href="${escape(href)}">${escape(title)}</a>`)
    .join("")}</footer>`;

const help = (config) =>
  config.help ? `<p class="help">${escape(config.help.text)} <a href="${escape(config.help.href)}">${escape(config.help.title)}</a></p>` : "";

function article({ config, page, body }) {
  const contents = page.headings.filter(({ level }) => level === 2 || level === 3);
  const neighbour = (item, title, kind) =>
    item ? `<a class="${kind}" href="${item.url}"><small>${title}</small>${escape(item.label)}</a>` : "<span></span>";
  return `<main id="content" tabindex="-1"><article>
<div class="page-top"><p class="eyebrow">${escape(page.group?.title ?? page.section?.title)}</p>
<button type="button" class="copy-page" data-copy-page="${page.source}">${COPY}<span>Скопировать Markdown</span></button></div>
<h1>${escape(page.heading)}</h1>
${page.description ? `<p class="lead">${escape(page.description)}</p>` : ""}
${contents.length > 1 ? `<details class="contents-phone"><summary>На этой странице</summary>${list(contents)}</details>` : ""}
${body}
</article>
<nav class="neighbours" aria-label="Соседние страницы">${neighbour(page.previous, "Назад", "previous")}${neighbour(page.next, "Дальше", "next")}</nav>
${help(config)}</main>
<aside class="contents">${contents.length > 1 ? `<nav aria-label="На этой странице"><h2>На этой странице</h2>${list(contents)}</nav>` : ""}</aside>`;
}

const list = (contents) =>
  `<ul>${contents.map(({ id, text, level }) => `<li class="level-${level}"><a href="#${id}">${escape(text)}</a></li>`).join("")}</ul>`;

export function render({ config, sections, page, body, assets, logo }) {
  const home = page.home;
  const title = home ? config.title : `${page.title} · ${config.title}`;
  const address = new URL(page.url, config.url).href;
  return `<!doctype html>
<html lang="${config.lang ?? "ru"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(page.description)}">
${config.index === false || page.missing ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${address}">`}
<meta property="og:type" content="article">
<meta property="og:title" content="${escape(home ? config.title : page.title)}">
<meta property="og:description" content="${escape(page.description)}">
${config.social ? `<meta property="og:image" content="${new URL(config.social, config.url).href}">` : ""}
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${config.favicon}">
<link rel="preload" href="${assets}/inter-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}/site.css">
<script src="${assets}/theme.js"></script>
<script type="module" src="${assets}/app.js"></script>
</head>
<body class="${home ? "home" : page.missing ? "missing" : "page"}">
${header({ config, sections, page, logo })}
<div class="shell">
<nav id="menu" class="side" aria-label="Страницы">${sideMenu(sections, page)}</nav>
${home || page.missing ? `<main id="content" tabindex="-1"><article>${body}</article>${help(config)}</main>` : article({ config, page, body })}
</div>
${footer(config)}
<dialog class="search" aria-label="Поиск"><form method="dialog"><label>${SEARCH}<input type="search" placeholder="Что найти?" aria-label="Что найти?" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="found"></label><button class="close">Закрыть</button></form><div id="found" role="listbox" aria-label="Найденное"></div><p class="state" role="status"></p></dialog>
<dialog class="zoom" aria-label="Изображение"><img alt=""></dialog>
</body>
</html>
`;
}
