import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { build, loadConfig } from "../src/build.mjs";
import { changesFeed, changesMarkdown } from "../src/changes.mjs";
import { faults, findReleases, updateChanges } from "../src/describe.mjs";

const sections = { Документы: "Documents", Вики: "Wiki" };
const entry = (ru, sources, more = {}) => ({ section: "Документы", type: "new", ru, en: "You can send a letter.", sources, ...more });

function project() {
  const root = mkdtempSync(path.join(tmpdir(), "changes-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t", GIT_COMMITTER_DATE: "2026-12-30T22:30:00Z" } }).trim();
  git("init", "-q", "-b", "main");
  for (const dir of ["docs", "docs-en"]) (mkdirSync(path.join(root, dir)), writeFileSync(path.join(root, dir, "letters.md"), "x"));
  const commit = (text) => git("commit", "-q", "--allow-empty", "-m", text);
  commit("start"), git("tag", "v1.0.0");
  commit("feat: письма (#1)"), commit("chore: release main"), git("tag", "v1.1.0");
  commit("fix: вики (#2)"), git("tag", "site-v9.0.0");
  const config = { root, name: "Проба", lang: "ru", content: "docs", translations: [{ lang: "en", content: "docs-en" }], changes: { data: "changes.json", after: "1.0.0", readers: "сотрудники", sections } };
  return { root, git, commit, config, data: () => JSON.parse(readFileSync(path.join(root, "changes.json"), "utf8")) };
}

/** Stands for the two runs of Codex. `write` answers for the writer, `check` for the checker. */
const model = (write, check = () => true) => {
  const calls = [];
  const ask = async (prompt, schema) => {
    const writer = "entries" in schema.properties;
    calls.push(writer ? "write" : "check");
    if (writer) return { skipped: [], ...write(prompt) };
    const entries = JSON.parse(/numbered from 0:\n([\s\S]*?\n\])/.exec(prompt)[1]);
    return { verdicts: entries.map((item) => ({ entry: item.entry, confirmed: check(item), reason: "file.ts" })) };
  };
  return { ask, calls };
};
const plain = (prompt) => ({ entries: [...prompt.matchAll(/^- (#\d+) /gm)].map(([, id]) => entry(`Можно отправить письмо ${id.slice(1)}.`, [id])) });

test("gives every change to the version that shipped it", async () => {
  const { root } = project();
  const found = await findReleases(root, { after: "1.0.0", next: "1.1.1", ignore: /release/ });
  assert.deepEqual(found.map(({ version, sources }) => [version, sources.map(({ id }) => id)]), [["1.1.0", ["#1"]], ["1.1.1", ["#2"]]]);
  assert.equal(found[0].date, "2026-12-31", "the date is Moscow time");
});

test("writes the missed releases and the coming one, newest first", async () => {
  const { config, data } = project();
  await updateChanges(config, { next: "1.1.1", ask: model(plain).ask });
  assert.deepEqual(data().releases.map(({ version, entries }) => [version, entries[0].sources]), [["1.1.1", ["#2"]], ["1.1.0", ["#1"]]]);
});

test("an entry that the checker does not confirm is not published", async () => {
  const { config, data } = project();
  const reports = await updateChanges(config, { ask: model(plain, () => false).ask });
  assert.deepEqual(data().releases[0].entries, []);
  assert.equal(reports[0].rejected[0].reason, "file.ts");
});

test("a rejected entry may be corrected, an accepted one is not repeated", async () => {
  const { config, data } = project();
  let turn = 0;
  const { ask, calls } = model(() => ({ entries: turn++ ? [entry("Верно два.", ["#1"])] : [entry("Верно.", ["#1"]), entry("Неверно.", ["#1"])] }), ({ ru }) => ru !== "Неверно.");
  await updateChanges(config, { ask });
  assert.deepEqual(data().releases[0].entries.map(({ ru }) => ru), ["Верно.", "Верно два."]);
  assert.deepEqual(calls, ["write", "check", "write", "check"]);
});

test("the same changes are taken from the earlier branch without the model", async () => {
  const { root, config, data } = project();
  await updateChanges(config, { next: "1.1.1", ask: model(plain).ask });
  const reuse = path.join(root, "old.json");
  cpSync(path.join(root, "changes.json"), reuse);
  const before = data();
  writeFileSync(path.join(root, "changes.json"), '{"releases":[]}');
  const { ask, calls } = model(plain);
  await updateChanges(config, { next: "1.2.0", reuse, ask });
  assert.deepEqual(calls, []);
  assert.equal(data().releases[0].version, "1.2.0");
  assert.deepEqual(data().releases[0].entries, before.releases[0].entries);
});

test("changes merged after the description join the release that shipped them", async () => {
  const { config, git, commit, data } = project();
  await updateChanges(config, { next: "1.1.1", ask: model(plain).ask });
  commit("feat: поздняя (#3)"), git("tag", "v1.1.1");
  const { ask, calls } = model(plain);
  await updateChanges(config, { ask });
  assert.deepEqual(data().releases.map(({ version, entries }) => [version, entries.length]), [["1.1.1", 2], ["1.1.0", 1]]);
  assert.deepEqual(calls, ["write", "check"]);
  const quiet = model(plain);
  await updateChanges(config, { ask: quiet.ask });
  assert.deepEqual(quiet.calls, []);
});

test("a planned version that changes its number is not published twice", async () => {
  const { config, data } = project();
  await updateChanges(config, { next: "1.1.1", ask: model(plain).ask });
  const { ask, calls } = model(plain);
  await updateChanges(config, { next: "1.2.0", ask });
  assert.deepEqual(data().releases.map(({ version }) => version), ["1.2.0", "1.1.0"]);
  assert.deepEqual(calls, []);
});

test("a site in one language has no links in the other", async () => {
  const { config, data } = project();
  delete config.translations;
  await updateChanges(config, { ask: model(plain).ask });
  assert.equal(data().releases[0].entries.length, 1);
  assert.match(faults(entry("Можно.", ["#1"], { en: "See [this](letters.md)." }), { config, sources: ["#1"] }).join(), /en: no page/);
});

test("a failure keeps the releases before it and the next run goes on", async () => {
  const { config, data } = project();
  const ask = async (prompt, schema) => {
    if (prompt.includes("Release 1.1.1.")) throw new Error("нет связи");
    return model(plain).ask(prompt, schema);
  };
  await assert.rejects(updateChanges(config, { next: "1.1.1", ask }), /1\.1\.1 и новее не описаны.*нет связи/s);
  assert.deepEqual(data().releases.map(({ version }) => version), ["1.1.0"]);
  await updateChanges(config, { next: "1.1.1", ask: model(plain).ask });
  assert.deepEqual(data().releases.map(({ version }) => version), ["1.1.1", "1.1.0"]);
});

test("a script finds a wrong language, link, section and source", () => {
  const { config } = project();
  const check = (more) => faults(entry("Можно отправить [письмо](letters.md).", ["#1"], more), { config, sources: ["#1"] }).join();
  assert.equal(check({}), "");
  assert.match(check({ en: "Письмо" }), /Russian letters/);
  assert.match(check({ ru: "Letter" }), /not Russian/);
  assert.match(check({ ru: "Можно [так](none.md)." }), /no page none\.md/);
  assert.match(check({ ru: "Можно [так](../docs-en/letters.md)." }), /no page/);
  assert.match(check({ section: "Иное" }), /unknown section/);
  assert.match(check({ sources: ["#9"] }), /sources/);
  assert.match(check({ ru: "Исправлено в #12." }), /pull requests/);
});

test("the page has versions, a filter and a feed", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "docs-"));
  cpSync(new URL("./site/", import.meta.url).pathname, dir, { recursive: true, filter: (name) => !name.includes("/build") });
  const page = path.join(dir, "docs/guide/second.md");
  writeFileSync(page, `${readFileSync(page, "utf8")}\n{% changes /%}\n\n## Версия 0.9\n\n- Прежний текст.\n`);
  const release = (version, entries) => ({ version, date: "2026-12-30", commits: [], entries });
  writeFileSync(path.join(dir, "changes.json"), JSON.stringify({ releases: [
    release("1.2.0", [entry("Исправлен [список](guide/index.md).", ["#2"], { type: "fixed", section: "Вики" }), entry("Можно отправить письмо.", ["#1"])]),
    release("1.1.1", []),
  ] }));
  const { out } = await build({ ...(await loadConfig(path.join(dir, "docs.config.mjs"))), changes: { data: "changes.json", sections } });
  const html = readFileSync(path.join(out, "docs/guide/second/index.html"), "utf8");
  assert.match(html, /<h2 id="версия-12--30-декабря-2026">Версия 1\.2 · 30 декабря 2026/);
  assert.match(html, /<strong>Документы\.<\/strong> Можно отправить письмо\.<\/li><li><strong>Вики · исправлено\.<\/strong> Исправлен <a href="\/docs\/guide\/">/);
  assert.doesNotMatch(html, /1\.1\.1|\{% changes/);
  assert.match(html, /Прежний текст/);
  assert.match(html, /data-change-filter="\[&quot;Документы&quot;,&quot;Вики&quot;\]"/);
  const feed = readFileSync(path.join(out, "changes.xml"), "utf8");
  assert.match(feed, /<title>Версия 1\.2 · 30 декабря 2026<\/title>/);
  assert.match(feed, /Исправлен список\./);
});

test("a product of several programs describes each by its own tags, folders and repository", async () => {
  const { root, git, commit, config, data } = project();
  const other = project();
  const change = (folder, subject) => (mkdirSync(path.join(root, folder), { recursive: true }), writeFileSync(path.join(root, folder, "code"), subject), git("add", "-A"), commit(subject));
  git("tag", "engine-v1.0.0"), git("tag", "monitor-v2.0.0");
  change("engine", "feat: шина (#11)"), change("monitor", "feat: экран (#12)"), change("site", "docs: страница (#13)");
  git("tag", "engine-v1.1.0"), git("tag", "monitor-v2.1.0");
  config.changes.components = [
    { name: "Engine", tag: "engine-v", after: "1.0.0", paths: ["!monitor", "!site"] },
    { name: "Monitor", tag: "monitor-v", after: "2.0.0", paths: ["monitor"] },
    { name: "Processes", tag: "v", after: "1.0.0", repo: path.relative(root, other.root) },
  ];
  delete config.changes.after;
  const prompts = [];
  const { ask } = model((prompt) => (prompts.push(prompt), plain(prompt)));
  await updateChanges(config, { ask });
  const found = () => data().releases.map(({ component, version, entries }) => [component, version, entries.flatMap(({ sources }) => sources)]);
  assert.deepEqual(found(), [["Engine", "1.1.0", ["#11"]], ["Monitor", "2.1.0", ["#12"]], ["Processes", "1.1.0", ["#1"]]]);
  assert.ok(prompts.some((prompt) => prompt.includes("of Processes") && prompt.includes(path.join(root, "docs"))), "the pages are in the repository of the site");
  const again = model(plain);
  await updateChanges(config, { ask: again.ask });
  assert.deepEqual([again.calls, found().length], [[], 3]);
});

test("the page names the program of a release", () => {
  const release = { component: "Engine", version: "5.4.0", date: "2026-12-28", commits: [], entries: [entry("Можно отправить письмо.", [])] };
  assert.match(changesMarkdown({ releases: [release] }, sections, "ru"), /^## Engine 5\.4 · 28 декабря 2026$/m);
  assert.match(changesFeed({ releases: [release] }, sections, { lang: "ru", title: "т", page: "https://x/", feed: "https://x/f" }), /version=Engine-5\.4\.0/);
});

test("the commit with the entries is not a change of the next release", async () => {
  const { config, commit, git, data } = project();
  commit("docs(docs-site): describe the shipped releases in the list of changes"), git("tag", "v1.1.1");
  await updateChanges(config, { ask: model(plain).ask });
  assert.deepEqual(data().releases[0].entries.flatMap(({ sources }) => sources), ["#2"]);
});

test("a program without its tag does not lose the work on the others", async () => {
  const { config, data } = project();
  config.changes.components = [{ name: "Engine & Monitor", after: "1.0.0" }, { name: "Processes", tag: "processes-v", after: "1.0.0" }];
  await assert.rejects(updateChanges(config, { ask: model(plain).ask }), /processes-v1\.0\.0/);
  assert.deepEqual(data().releases.map(({ component }) => component), ["Engine & Monitor"]);
  const feed = changesFeed(data(), sections, { lang: "ru", title: "т", page: "https://x/", feed: "https://x/f" });
  assert.match(feed, /version=Engine%20%26%20Monitor-1\.1\.0/);
});
