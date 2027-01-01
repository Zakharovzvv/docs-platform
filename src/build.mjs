import { themeScript } from "@zakharovzvv/design/theme";
import { layoutCSS, readerTheme } from "@zakharovzvv/design/docs";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { bundledLanguages, createHighlighter } from "shiki";
import { LABELS } from "../client/labels.mjs";
import { CHANGES_TAG, changeSections, changesFeed, changesMarkdown, readChanges } from "./changes.mjs";
import { escape, frontmatter, openapiList, parseCsv } from "./data.mjs";
import { size } from "./images.mjs";
import { render } from "./layout.mjs";
import { diagramName, diagramOf, html, longTexts, parse, plain, problems as tagProblems, slugger, transform, vocabulary } from "./markdown.mjs";
import { buildMenu } from "./menu.mjs";

const client = new URL("../client/", import.meta.url).pathname;
const fonts = path.join(path.dirname(createRequire(import.meta.url).resolve("@fontsource-variable/inter/package.json")), "files");
const FONT_FILES = ["cyrillic", "cyrillic-ext", "latin", "latin-ext"].map((set) => `inter-${set}-wght-normal.woff2`);

export class DocsError extends Error {
  constructor(problems) {
    super(`Документация не собрана, ошибок: ${problems.length}\n${problems.map((text) => `- ${text}`).join("\n")}`);
    this.problems = problems;
  }
}

const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort()
    : [];

export async function loadConfig(file) {
  const root = path.dirname(path.resolve(file));
  const { default: config } = await import(`${pathToFileURL(path.resolve(file))}?at=${Date.now()}`);
  return { diagrams: "diagrams", static: [], menu: [], base: "/", lang: "ru", ...config, root };
}

/** The site in its main language and its translations. A translation repeats every page under its own prefix, for example /en/. */
function editionsOf(config) {
  const inMenu = (items, titles, lost) => items.map((item) => (typeof item === "string" ? item : { title: titles[item.title] ?? (lost.push(item.title), item.title), pages: inMenu(item.pages, titles, lost) }));
  return [config, ...(config.translations ?? [])].map((own, number) => {
    const prefix = number ? `/${own.lang}` : "";
    const problems = [];
    if (!LABELS[own.lang]) throw new DocsError([`нет текстов для языка «${own.lang}». Есть: ${Object.keys(LABELS).join(", ")}`]);
    const lost = [];
    const menu = number ? inMenu(config.menu, own.menuTitles ?? {}, lost) : config.menu;
    problems.push(...lost.map((title) => `меню: нет перевода «${title}» в menuTitles`));
    const labels = LABELS[own.lang];
    const headerLabel = own.headerLabel?.trim() || labels.documentation;
    return { config: { ...config, ...own, headerLabel, menu, base: prefix + config.base, home: `${prefix}/` }, labels, problems };
  });
}

// Every open site has the same home page and the same help lines. A product fills them with its own texts, screens and addresses.
const HOME = { hero: "верх страницы с поиском", showcase: "шаги со снимками", columns: "инструкции по ролям", cards: "карточки справки" };
const HELP = { support: "помощь", news: "список изменений", talk: "связь с командой" };

function checkOpenSite({ config, pages, problems }, own) {
  if (config.index === false) return;
  const lines = new Set((own.help ?? []).map(({ icon }) => icon));
  for (const [icon, text] of Object.entries(HELP)) if (!lines.has(icon)) problems.push(`help: нет строки «${text}» (icon: "${icon}")`);
  if (!config.footer?.length) problems.push("footer: нет ссылок в подвале");
  const home = pages.get("index");
  if (!home) return;
  const tags = [...home.ast.walk()].filter(({ type }) => type === "tag");
  for (const [tag, text] of Object.entries(HOME)) if (!tags.some((node) => node.tag === tag)) problems.push(`index.md: нет блока «${text}» ({% ${tag} %})`);
  const order = Object.keys(HOME).filter((tag) => tags.some((node) => node.tag === tag));
  const actual = [...new Set(tags.map(({ tag }) => tag).filter((tag) => tag in HOME))];
  if (order.join() !== actual.join()) problems.push(`index.md: порядок блоков ${actual.join(", ")}, нужен ${order.join(", ")}`);
  if (tags.some((node) => node.tag === "hero" && !node.attributes.art)) problems.push("index.md: в {% hero %} нет рисунка art");
}

function loadPages(config, problems) {
  const dir = path.join(config.root, config.content);
  const pages = new Map();
  for (const file of walk(dir).filter((name) => name.endsWith(".md"))) {
    const name = path.relative(dir, file);
    const id = name.replace(/\.md$/, "");
    try {
      let { data, body } = frontmatter(readFileSync(file, "utf8"), name);
      const changes = config.changes && CHANGES_TAG.test(body) ? readChanges(config) : null;
      if (changes) body = body.replace(CHANGES_TAG, () => changesMarkdown(changes, config.changes.sections, config.lang, path.posix.dirname(name)));
      for (const field of ["title", "description"]) if (!data[field]) problems.push(`${name}: нет поля ${field}`);
      const home = id === "index";
      const url = home ? config.home : `${config.base}${id.replace(/(^|\/)index$/, "$1").replace(/\/?$/, "/")}`;
      pages.set(id, {
        id, name, file, home, url, body, changes, lang: config.lang,
        source: `${config.base}${name}`,
        title: data.title, label: data.label ?? data.title, description: data.description,
        ast: parse(body, name), headings: [], ids: new Set(),
      });
    } catch (error) {
      problems.push(error.message.startsWith(name) ? error.message : `${name}: ${error.message}`);
    }
  }
  return pages;
}

async function highlighter(pages) {
  const used = new Set();
  for (const { ast } of pages) for (const node of ast.walk()) if (node.type === "fence") used.add(node.attributes.language);
  const langs = [...used].filter((name) => name in bundledLanguages);
  const shiki = await createHighlighter({ themes: ["github-dark-default"], langs });
  return (text, language, labels) =>
    `<div class="code"><div class="code-bar"><span>${language && language !== "text" ? escape(language) : ""}</span><button type="button" data-copy aria-label="${labels.copyCode}">${labels.copy}</button></div>${shiki.codeToHtml(text, {
      lang: langs.includes(language) ? language : "text",
      theme: "github-dark-default",
    })}</div>`;
}

/** Renders the text of one page and collects what it refers to. */
function renderPage(page, { config, labels, pages, files, code, links, problems }) {
  const raw = [];
  const slug = slugger();
  const at = (text) => problems.push(`${page.name}: ${text}`);
  const asset = (src) => {
    const file = files.get(src);
    if (!file) at(`нет файла ${src}`);
    return file;
  };
  const read = (src) => {
    const file = asset(src);
    return file ? readFileSync(file, "utf8") : "";
  };
  const tools = {
    labels,
    slug(text, level) {
      const id = slug(text);
      page.ids.add(id);
      page.headings.push({ id, text, level });
      return id;
    },
    link(href) {
      if (/^(https?:|mailto:|tel:)/.test(href)) return /^http/.test(href) ? { href, rel: "noopener" } : { href };
      href = decodeURI(href); // The parser encodes Russian letters.
      const [target, hash = ""] = href.split("#");
      if (!target) links.push({ from: page, to: page, hash });
      else if (target.startsWith("/")) {
        const to = [...pages.values()].find(({ url }) => url === target.replace(/\/?$/, "/"));
        if (to) links.push({ from: page, to, hash });
        else asset(target);
      } else {
        const id = path.posix.join(path.posix.dirname(page.name), target).replace(/\.md$/, "").replace(/\/$/, "/index");
        const to = pages.get(id);
        if (!to) at(`ссылка ведёт на страницу, которой нет: ${href}`);
        else {
          links.push({ from: page, to, hash });
          return { href: `${to.url}${hash && `#${hash}`}` };
        }
      }
      return { href };
    },
    image(address) {
      const src = /%[0-9A-F]{2}/i.test(address) ? decodeURI(address) : address;
      if (/^https?:/.test(src)) at(`изображение с чужого сайта: ${src}`);
      const file = files.get(src) ?? (src.startsWith("/diagrams/") ? undefined : asset(src)); // diagram() has already reported it
      return { src, ...(file ? size(file) : {}) };
    },
    /** A picture may have a pair for the dark theme: /screens/box.webp and /screens/dark/box.webp. */
    darkOf(address) {
      const src = path.posix.join(path.posix.dirname(address), "dark", path.posix.basename(address));
      return files.has(src) ? src : "";
    },
    diagram(content) {
      const { title, source } = diagramOf(content);
      const src = `/diagrams/${diagramName(source)}`;
      if (!files.has(src)) at(`схема «${title}» не нарисована, выполните docs-platform diagrams`);
      return { title, src };
    },
    csv: (src) => parseCsv(read(src)),
    svg: (src) => read(src),
    openapi: (src) => openapiList(read(src)),
    raw: (text) => ({ $$mdtype: "Tag", name: "x-raw", attributes: { id: raw.push(text) - 1 }, children: [] }),
    code: (text, language) => code(text, language, labels),
  };
  const markdoc = vocabulary(tools);
  problems.push(...tagProblems(page.ast, markdoc, page.name));
  if (config.paragraph) problems.push(...longTexts(page.ast, config.paragraph, page.name));
  const tree = [transform(page.ast, markdoc)].flat(Infinity).filter((node) => node != null);
  // The first heading of the page is shown by the layout.
  const top = tree.findIndex((node) => node.name === "h1");
  page.heading = top >= 0 && !page.home ? plain(tree.splice(top, 1)) : page.title;
  page.sections = split(page, tree);
  return html(tree).replace(/<x-raw id="(\d+)"><\/x-raw>/g, (_, number) => raw[number]);
}

/** Text of the page cut by headings, for the search. */
function split(page, tree) {
  const sections = [{ url: page.url, title: page.title, heading: "", text: page.description ?? "" }];
  const block = /^(tr|td|th|li|p|ul|ol|div|br)$/;
  const text = (node) => {
    if (typeof node !== "object" || !node) return String(node ?? "");
    if (node.attributes?.class === "anchor") return "";
    return (node.children ?? []).map(text).join("") + (block.test(node.name) ? " " : "");
  };
  for (const node of tree) {
    const body = text(node).replace(/\s+/g, " ").trim();
    if (/^h[23]$/.test(node.name)) sections.push({ url: `${page.url}#${node.attributes.id}`, title: page.title, heading: body, text: "" });
    else if (body) sections.at(-1).text += ` ${body}`;
  }
  return sections.map((section) => ({ ...section, text: section.text.trim() }));
}

/** Nothing from the forbidden list and no requests to other hosts may reach the reader. */
function checkOutput(out, forbidden, problems) {
  const patterns = forbidden.map((item) => new RegExp(item.source ?? item, "giu"));
  for (const file of walk(out).filter((name) => /\.(html|md|txt|xml|json|svg|csv|ya?ml|css|js|mjs)$/.test(name))) {
    const text = readFileSync(file, "utf8");
    const name = path.relative(out, file);
    for (const pattern of patterns)
      for (const found of new Set(text.match(pattern))) problems.push(`${name}: запрещённый текст «${found}»`);
    if (/\.(html|css|svg)$/.test(name))
      for (const [request] of text.matchAll(/(?:\ssrc=|<link[^>]+rel="(?:stylesheet|preload|icon)"[^>]+href=|url\(|@import\s+)["']?https?:[^"')\s>]+/g))
        problems.push(`${name}: запрос к чужому сайту ${request.trim()}`);
  }
}

export async function build(config, { out = config.out, reload = "" } = {}) {
  const problems = [];
  const target = path.resolve(config.root, out);
  const files = new Map();
  const reader = config.brand ? readerTheme(config.brand) : null;
  for (const dir of config.static)
    for (const file of walk(path.join(config.root, dir))) files.set(`/${path.relative(path.join(config.root, dir), file)}`, file);
  const drawn = path.join(config.root, config.diagrams);
  for (const file of walk(drawn)) files.set(`/diagrams/${path.basename(file)}`, file);

  if (reader) {
    config = { ...config, favicon: "/favicon.svg" };
    files.set(config.favicon, reader.favicon);
  }
  if (!files.has(config.favicon)) problems.push(`нет файла ${config.favicon}`);

  const editions = editionsOf(config);
  for (const edition of editions) edition.pages = loadPages(edition.config, edition.problems);
  const code = await highlighter(editions.flatMap(({ pages }) => [...pages.values()]));
  for (const edition of editions) {
    const { pages, problems } = edition;
    if (!pages.has("index")) problems.push("нет главной страницы index.md");
    for (const other of editions) for (const id of other.pages.keys()) if (!pages.has(id)) problems.push(`нет страницы ${id}.md, она есть на языке ${other.config.lang}`);
    for (const page of pages.values()) page.editions = editions.map((other) => other.pages.get(page.id)).filter(Boolean);
    edition.sections = buildMenu(edition.config.menu, pages, "index", problems);
    checkOpenSite(edition, edition.config.lang === config.lang ? config : config.translations.find(({ lang }) => lang === edition.config.lang));
    const links = [];
    edition.bodies = new Map([...pages.values()].map((page) => [page, renderPage(page, { ...edition, files, code, links })]));
    for (const { from, to, hash } of links)
      if (hash && !to.ids.has(hash)) problems.push(`${from.name}: нет раздела #${hash} на странице ${to.name}`);
  }
  problems.push(...editions.flatMap((edition, number) => edition.problems.map((text) => (number ? `[${edition.config.lang}] ${text}` : text))));
  if (problems.length) throw new DocsError(problems);

  const accent = `:root{--accent:${config.accent?.light ?? "#2563eb"};--accent-dark:${config.accent?.dark ?? "#5493f8"}}\n`;
  const base = readFileSync(client + "site.css", "utf8");
  const defaults = reader ? "" : readFileSync(client + "fonts.css", "utf8");
  const parts = { "site.css": [accent, defaults, base, layoutCSS, reader?.css].join("\n") };
  for (const { config, pages } of editions)
    parts[`search.${config.lang}.json`] = JSON.stringify([...pages.values()].filter(({ home }) => !home).flatMap((page) => page.sections));
  parts["theme.js"] = themeScript;
  for (const name of ["app.js", "labels.mjs", "search.mjs"]) parts[name] = readFileSync(client + name, "utf8");
  if (reload) parts["app.js"] += reload;
  const digest = createHash("sha256").update(JSON.stringify(parts));
  const fontDir = reader?.fonts ?? fonts;
  const fontFiles = reader?.files ?? FONT_FILES;
  if (reader) for (const name of fontFiles) digest.update(readFileSync(path.join(fontDir, name)));
  const version = digest.digest("hex").slice(0, 12);
  const assets = `/_docs/${version}`;

  rmSync(target, { recursive: true, force: true });
  const write = (url, text) => {
    const file = path.join(target, url);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  const used = new Set(editions.flatMap(({ pages }) => [...pages.values()]).flatMap(({ ast }) => [...ast.walk()].filter((node) => node.attributes.language === "plantuml").map((node) => diagramName(diagramOf(node.attributes.content).source))));
  for (const [url, file] of files) if (!url.startsWith("/diagrams/") || used.has(path.basename(url))) (mkdirSync(path.dirname(path.join(target, url)), { recursive: true }), cpSync(file, path.join(target, url)));
  for (const [name, text] of Object.entries(parts)) write(`${assets}/${name}`, text);
  for (const name of fontFiles) write(`${assets}/${reader ? "fonts/" : ""}${name}`, readFileSync(path.join(fontDir, name)));

  const address = (url) => new URL(url, config.url).href;
  const open = config.index !== false;
  for (const { config, labels, pages, sections, bodies } of editions) {
    const logo = reader?.logo ?? (config.logo ? readFileSync(path.join(config.root, config.logo), "utf8") : `<b>${escape(config.name)}</b>`);
    const view = { config, sections, assets, logo };
    for (const [page, body] of bodies) {
      if (page.changes) {
        page.feed = `${config.home}changes.xml`;
        page.changeSections = changeSections(page.changes, config.changes.sections, config.lang);
        write(page.feed, changesFeed(page.changes, config.changes.sections, { lang: config.lang, title: `${config.name}: ${page.title}`, page: address(page.url), feed: address(page.feed) }));
      }
      write(`${page.url}index.html`, render({ ...view, page, body }));
      write(page.source, `# ${page.heading}\n\n${page.body.trim().replace(/^# .+\n+/, "")}\n`);
    }
    const { title, heading, text, home } = labels.missing;
    const missing = { missing: true, url: `${config.home}404`, title, description: "", headings: [], lang: config.lang, editions: editions.map((other) => ({ lang: other.config.lang, url: other.config.home })) };
    write(`${config.home}404.html`, render({ ...view, page: missing, body: `<h1>${heading}</h1><p class="lead">${text}</p><button type="button" class="search-open wide" data-search>${labels.searchWide}</button><p><a href="${config.home}">${home}</a></p>` }));
    write(`${config.home}llms.txt`, `# ${config.title}\n\n> ${pages.get("index").description}\n${sections.map(({ title, groups }) => `\n## ${title}\n\n${groups.flatMap((group) => group.pages).map((page) => `- [${page.title}](${address(page.source)}): ${page.description}`).join("\n")}\n`).join("")}`);
  }

  write("robots.txt", open ? `User-agent: *\nAllow: /\nSitemap: ${address("/sitemap.xml")}\n` : "User-agent: *\nDisallow: /\n");
  const all = editions.flatMap(({ pages, sections }) => [pages.get("index"), ...sections.flatMap(({ groups }) => groups.flatMap((group) => group.pages))]);
  if (open) write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(({ url }) => `<url><loc>${address(url)}</loc></url>`).join("\n")}\n</urlset>\n`);

  checkOutput(target, config.forbidden ?? [], problems);
  if (problems.length) {
    rmSync(target, { recursive: true, force: true });
    throw new DocsError(problems);
  }
  return { pages: all.length, out: target };
}
