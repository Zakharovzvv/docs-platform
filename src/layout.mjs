import { escape } from "./data.mjs";
import { COPY, FILE, HELP, MENU, SEARCH, THEME } from "./icons.mjs";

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

function header({ config, sections, page, logo }) {
  return `<a class="skip" href="#content">К содержанию</a>
<header class="top"><div class="bar">
<button type="button" class="icon menu-open" aria-label="Меню" aria-expanded="false" aria-controls="menu">${MENU}</button>
<a class="brand" href="/" aria-label="${escape(config.title)}">${logo}<span>Документация</span></a>
<button type="button" class="search-open" data-search aria-label="Поиск">${SEARCH}<span>Поиск</span><kbd>⌘K</kbd></button>
<div class="tools"><button type="button" class="icon" data-theme-switch aria-label="Сменить тему">${THEME}</button>
${config.site ? `<a class="site" href="${config.site.href}">${escape(config.site.title)}</a>` : ""}</div>
</div>
<nav class="sections" aria-label="Разделы">${sections
    .map((section) => `<a href="${firstPage(section)?.url ?? "/"}"${current(section === page.section, "true")}>${escape(section.title)}</a>`)
    .join("")}</nav></header>`;
}

const footer = (config) =>
  `<footer class="bottom"><p>${escape(config.owner ?? config.name)}</p>${(config.footer ?? [])
    .map(({ title, href }) => `<a href="${escape(href)}">${escape(title)}</a>`)
    .join("")}</footer>`;

// A closed site has no llms.txt for outside readers, so the line about it is only on open ones.
function help(config) {
  const lines = [...(config.help ?? [])];
  if (config.index !== false) lines.push({ icon: "ai", text: "LLM?", title: "Прочитайте llms.txt", href: "/llms.txt" });
  if (!lines.length) return "";
  return `<aside class="help" aria-label="Помощь"><ul>${lines
    .map(({ icon, text, title, href }) => {
      if (!HELP[icon]) throw new Error(`Неизвестный значок «${icon}» в help. Есть: ${Object.keys(HELP).join(", ")}`);
      return `<li>${HELP[icon]}<p>${escape(text)} <a href="${escape(href)}">${escape(title)}</a>.</p></li>`;
    })
    .join("")}</ul><p>Работает на <a href="https://markdoc.dev">Markdoc</a></p></aside>`;
}

function article({ config, page, body }) {
  const contents = page.headings.filter(({ level }) => level === 2 || level === 3);
  const neighbour = (item, title, kind) =>
    item ? `<a class="${kind}" href="${item.url}"><small>${title}</small>${escape(item.title)}</a>` : "<span></span>";
  return `<main id="content" tabindex="-1"><article>
<p class="crumbs"><a href="/">Документация</a><a href="${firstPage(page.section).url}">${escape(page.section.title)}</a>${page.group?.title ? `<span>${escape(page.group.title)}</span>` : ""}</p>
<h1>${escape(page.heading)}</h1>
<p class="lead">${escape(page.description)}</p>
<div class="actions"><button type="button" data-copy-page="${page.source}">${COPY}<span>Скопировать для ИИ</span></button><a href="${page.source}">${FILE}Открыть Markdown</a></div>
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
