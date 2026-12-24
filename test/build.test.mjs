import assert from "node:assert/strict";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { build, loadConfig } from "../src/build.mjs";
import { LABELS } from "../client/labels.mjs";
import { parseCsv } from "../src/data.mjs";

const sample = new URL("./site/", import.meta.url).pathname;
const site = () => {
  const dir = mkdtempSync(path.join(tmpdir(), "docs-"));
  cpSync(sample, dir, { recursive: true, filter: (name) => !name.includes("/build") });
  return dir;
};
const run = async (dir, change = {}) => build({ ...(await loadConfig(path.join(dir, "docs.config.mjs"))), ...change });
const failure = async (text, expected, file = "docs/guide/second.md") => {
  const dir = site();
  appendFileSync(path.join(dir, file), `\n${text}\n`);
  await assert.rejects(run(dir), (error) => (assert.match(error.message, expected), true));
};

test("builds pages, copies, search and lists", async () => {
  const dir = site();
  const { pages, out } = await run(dir);
  const read = (name) => readFileSync(path.join(out, name), "utf8");
  assert.equal(pages, 3);
  const page = read("docs/guide/index.html");
  assert.match(page, /<h1>Раздел целиком<\/h1>/);
  assert.match(page, /href="\/docs\/guide\/second\/#места-хранения"/);
  assert.match(page, /Пробирка<br/);
  assert.match(page, /<figure><img src="\/icon\.svg" width="10" height="20" alt="Значок"/);
  assert.match(page, /class="shiki/);
  assert.match(page, /<a class="next" href="\/docs\/guide\/second\/"/);
  assert.doesNotMatch(page, /x-raw/);
  assert.match(read("docs/guide/second/index.html"), /id="места-хранения-1"/);
  assert.match(read("docs/guide/second/index.html"), /<aside class="callout warning">/);
  assert.match(read("index.html"), /<div class="cards"><a href="\/docs\/guide\/" class="card"><strong>Раздел<\/strong>/);
  const home = read("index.html");
  assert.match(home, /class="hero-art"><svg/);
  assert.equal(home.match(/class="scene"/g).length, 2);
  assert.equal(home.match(/data-open/g).length, 1);
  assert.match(home, /class="columns"><section><h3><a href="\/docs\/guide\/"/);
  assert.match(read("docs/guide/index.md"), /^# Раздел целиком\n\nСмотрите/);
  assert.match(read("llms.txt"), /\[Вторая\]\(https:\/\/docs\.example\.org\/docs\/guide\/second\.md\)/);
  assert.match(read("sitemap.xml"), /docs\/guide\/second\//);
  assert.ok(existsSync(path.join(out, "404.html")));
  const assets = /\/_docs\/\w+/.exec(page)[0];
  const sections = JSON.parse(read(`${assets}/search.ru.json`));
  assert.ok(sections.some(({ url }) => url === "/docs/guide/second/#места-хранения-1"));
  assert.ok(!sections.some(({ heading }) => heading.includes("#")));
});

test("a picture with a dark pair follows the theme", async () => {
  const dir = site();
  cpSync(path.join(dir, "static/icon.svg"), path.join(dir, "static/dark/icon.svg"));
  const { out } = await run(dir);
  const page = readFileSync(path.join(out, "docs/guide/index.html"), "utf8");
  assert.match(page, /src="\/icon\.svg"[^>]+class="light-only"/);
  assert.match(page, /src="\/dark\/icon\.svg"[^>]+class="dark-only"/);
});

test("an internal site is closed for search engines", async () => {
  const { out } = await run(site(), { index: false });
  assert.match(readFileSync(path.join(out, "robots.txt"), "utf8"), /Disallow: \//);
  assert.match(readFileSync(path.join(out, "index.html"), "utf8"), /noindex/);
  assert.ok(!existsSync(path.join(out, "sitemap.xml")));
});

test("every page ends with the help links of the project", async () => {
  const help = [{ icon: "support", text: "Не нашли ответ?", title: "Напишите нам", href: "https://example.org/support/" },
    { icon: "news", text: "Посмотрите", title: "изменения", href: "/docs/guide/" }, { icon: "talk", text: "Вопросы?", title: "Спросите", href: "https://example.org" }];
  const { out } = await run(site(), { help });
  for (const name of ["index.html", "404.html", "docs/guide/index.html"]) {
    const page = readFileSync(path.join(out, name), "utf8");
    assert.match(page, /<aside class="help".*Не нашли ответ\? <a href="https:\/\/example\.org\/support\/">Напишите нам<\/a>.*href="\/llms\.txt"/, name);
    assert.doesNotMatch(page, /markdoc/i, name);
  }
  const closed = await run(site(), { index: false, help: [] });
  assert.doesNotMatch(readFileSync(path.join(closed.out, "index.html"), "utf8"), /class="help"/);
  await assert.rejects(run(site(), { help: [...help, { ...help[0], icon: "unknown" }] }), /Неизвестный значок/);
});

test("broken pages stop the build", async () => {
  await failure("[нет](./none.md)", /нет: \.\/none\.md/);
  await failure("[нет](#нигде)", /нет раздела #нигде/);
  await failure("![нет](/none.png)", /нет файла \/none\.png/);
  await failure("{% unknown /%}", /Undefined tag: 'unknown'/);
  await failure("{% callout type=\"wrong\" %}x{% /callout %}", /type/);
  await failure("![чужая](https://example.org/a.png)", /чужого сайта/);
  await failure("Адрес secret.example здесь", /запрещённый текст «secret\.example»/);
  await failure("```plantuml Схема\n@startuml\nA -> B\n@enduml\n```", /схема «Схема» не нарисована/);
});

test("every page is in the menu exactly once", async () => {
  const dir = site();
  writeFileSync(path.join(dir, "docs/lost.md"), "---\ntitle: Потерянная\ndescription: Нет в меню.\n---\nТекст\n");
  await assert.rejects(run(dir), /страница lost никуда не добавлена/);
  await assert.rejects(run(site(), { menu: [{ title: "А", pages: ["guide/index", "guide/index", "guide/second", "none"] }] }), /указана дважды[\s\S]*нет страницы none/);
});

test("reads quoted cells of CSV", () => {
  assert.deepEqual(parseCsv('a,b\n"x, ""y""","1\n2"\n'), [["a", "b"], ['x, "y"', "1\n2"]]);
});

test("stops on a wall of text when the limit is set", async () => {
  const dir = site();
  const limit = { paragraph: 300 };
  await run(dir, limit);
  appendFileSync(path.join(dir, "docs/guide/second.md"), `\n- ${"слово ".repeat(60)}\n`);
  await run(dir);
  await assert.rejects(run(dir, limit), /guide\/second\.md:\d+ сплошной текст, знаков: 359, можно до 300/);
});

test("a drawing is a part of the page and has a layout for phones", async () => {
  const dir = site();
  appendFileSync(path.join(dir, "docs/guide/second.md"), '\n{% drawing src="/icon.svg" narrow="/icon.svg" alt="Путь" caption="Подпись" /%}\n');
  const { out } = await run(dir);
  const page = readFileSync(path.join(out, "docs/guide/second/index.html"), "utf8");
  assert.match(page, /<figure class="drawing"><div role="img" aria-label="Путь"><div class="wide-only"><svg[\s\S]+<div class="narrow-only"><svg[\s\S]+<figcaption>Подпись<\/figcaption>/);
  await failure('{% drawing src="/none.svg" alt="Нет" /%}', /нет файла \/none\.svg/);
});

const english = {
  "index.md": `---
title: Home
description: A test site.
---
{% hero title="Sample" art="/icon.svg" %}
Short.
{% /hero %}
{% showcase %}
{% scene title="Step" image="/icon.svg" alt="Icon" href="guide/index.md" link="More" %}First step{% /scene %}
{% /showcase %}
{% columns %}
{% column title="Role" href="guide/index.md" %}
- [Second](guide/second.md)
{% /column %}
{% /columns %}
{% cards %}
{% card title="Section" href="guide/index.md" %}Where to go next{% /card %}
{% /cards %}
`,
  "guide/index.md": "---\ntitle: Section\ndescription: First page.\n---\nSee [the second](./second.md#storage-places).\n\n```json\n{}\n```\n",
  "guide/second.md": "---\ntitle: Second\ndescription: Placing aliquots.\n---\n## Storage places\n\nAliquots are placed in storage.\n\n## Boxes\n\nText.\n",
};
const translated = (change = {}) => {
  const dir = site();
  for (const [name, text] of Object.entries({ ...english, ...change })) {
    if (text === null) continue;
    mkdirSync(path.dirname(path.join(dir, "docs-en", name)), { recursive: true });
    writeFileSync(path.join(dir, "docs-en", name), text);
  }
  return dir;
};
const translations = [{ lang: "en", name: "Sample", title: "Sample documentation", content: "docs-en", help: ["support", "news", "talk"].map((icon) => ({ icon, text: icon, title: "Open", href: "https://example.org" })), menuTitles: { Начало: "Start", Задачи: "Tasks" } }];

test("a translation repeats every page under its prefix", async () => {
  const { pages, out } = await run(translated(), { translations });
  const read = (name) => readFileSync(path.join(out, name), "utf8");
  assert.equal(pages, 6);
  const page = read("en/docs/guide/index.html");
  assert.match(page, /<html lang="en">/);
  assert.match(page, /href="\/en\/docs\/guide\/second\/#storage-places"/);
  assert.match(page, /<a class="language" href="\/docs\/guide\/" hreflang="ru"/);
  assert.match(page, /hreflang="ru" href="https:\/\/docs\.example\.org\/docs\/guide\/"/);
  assert.match(page, /hreflang="x-default" href="https:\/\/docs\.example\.org\/docs\/guide\/"/);
  for (const name of ["en/index.html", "en/404.html", "en/docs/guide/index.html", "en/docs/guide/second/index.html", "en/llms.txt"])
    assert.doesNotMatch(read(name).replace(/title="Русский"/g, ""), /[А-Яа-яЁё]/, name);
  assert.match(read("docs/guide/index.html"), /<a class="language" href="\/en\/docs\/guide\/" hreflang="en"/);
  assert.match(read("docs/guide/index.html"), /<html lang="ru">/);
  assert.match(read("sitemap.xml"), /\/docs\/guide\/<[\s\S]*\/en\/docs\/guide\/</);
  const assets = /\/_docs\/\w+/.exec(page)[0];
  assert.ok(JSON.parse(read(`${assets}/search.en.json`)).every(({ url }) => url.startsWith("/en/")));
  assert.ok(JSON.parse(read(`${assets}/search.ru.json`)).every(({ url }) => !url.startsWith("/en/")));
});

test("header and breadcrumbs use the escaped label of the current edition", async () => {
  const { out } = await run(translated(), {
    headerLabel: "Справочник <команды>",
    translations: [{ ...translations[0], headerLabel: "Team & partners" }],
  });
  for (const [prefix, label] of [["", "Справочник &lt;команды&gt;"], ["en/", "Team &amp; partners"]]) {
    const page = readFileSync(path.join(out, prefix, "docs/guide/index.html"), "utf8");
    assert.ok(page.includes(`<span>${label}</span></a>`));
    assert.ok(page.includes(`<p class="crumbs"><a href="/${prefix}">${label}</a>`));
  }
});

test("an omitted translation label falls back to its own language", async () => {
  const { out } = await run(translated(), { headerLabel: "Справочник", translations });
  assert.match(readFileSync(path.join(out, "en/index.html"), "utf8"), /<span>Documentation<\/span>/);
  const plain = await run(site(), { headerLabel: " " });
  assert.match(readFileSync(path.join(plain.out, "index.html"), "utf8"), /<span>Документация<\/span>/);
});

test("an open site has the whole home page, the help lines and the footer", async () => {
  const lost = async (dir, change, expected) => assert.rejects(run(dir, change), (error) => (expected.forEach((text) => assert.match(error.message, text)), true));
  const dir = site();
  const home = path.join(dir, "docs/index.md");
  const text = readFileSync(home, "utf8");
  for (const tag of ["showcase", "columns", "cards"]) {
    writeFileSync(home, text.replace(new RegExp(`\\{% ${tag} %\\}[^]*\\{% /${tag} %\\}`), ""));
    await lost(dir, {}, [new RegExp(`index\\.md: нет блока .*${tag}`)]);
  }
  const columns = text.match(/\{% columns %\}[^]*\{% \/columns %\}\n/)[0];
  writeFileSync(home, text.replace(columns, "").replace("{% showcase %}", `${columns}{% showcase %}`));
  await lost(dir, {}, [/порядок блоков hero, columns, showcase, cards, нужен hero, showcase, columns, cards/]);
  writeFileSync(home, text.replace(' art="/icon.svg"', ""));
  await lost(dir, {}, [/нет рисунка art/]);
  await run(dir, { index: false, help: [], footer: [] });
  writeFileSync(home, text);
  await lost(dir, { help: [], footer: [] }, [/icon: "support"/, /icon: "news"/, /icon: "talk"/, /footer: нет ссылок/]);
  await lost(translated(), { translations: [{ ...translations[0], help: undefined }] }, [/\[en\] help: нет строки «помощь»/]);
});

test("a page or a menu title without a pair stops the build", async () => {
  await assert.rejects(run(translated({ "guide/second.md": null }), { translations }), /\[en\] нет страницы guide\/second\.md, она есть на языке ru/);
  await assert.rejects(run(translated({ "new.md": english["index.md"] }), { translations }), /нет страницы new\.md, она есть на языке en/);
  await assert.rejects(run(translated(), { translations: [{ ...translations[0], menuTitles: { Начало: "Start" } }] }), /нет перевода «Задачи»/);
  await assert.rejects(run(translated(), { translations: [{ ...translations[0], lang: "xx" }] }), /нет текстов для языка «xx»/);
});

test("the reader has the same texts in every language", () => {
  const keys = (value) => (typeof value === "object" ? Object.entries(value).map(([key, item]) => [key, keys(item)]) : typeof value);
  assert.deepEqual(keys(LABELS.en), keys(LABELS.ru));
});
