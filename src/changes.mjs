import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { escape } from "./data.mjs";

export const CHANGES_TAG = /^\{% changes \/%\}$/m;
const ORDER = ["new", "improved", "fixed"];
const WORDS = {
  ru: { version: "Версия", fixed: "исправлено", locale: "ru-RU" },
  en: { version: "Version", fixed: "fixed", locale: "en-US" },
};

/** The data file of the list of changes. A new product starts from an empty one. */
export function readChanges(config) {
  const file = path.join(config.root, config.changes.data);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { releases: [] };
}

const day = (date, lang) =>
  new Intl.DateTimeFormat(WORDS[lang].locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)).replace(/\s*г\.$/, "");
/** Products with several programs name the program, the others say only "Version". */
const heading = ({ component, version, date }, lang) => `${component ?? WORDS[lang].version} ${version.replace(/^(\d+\.\d+)\.0$/, "$1")} · ${day(date, lang)}`;
const sectionName = (sections, name, lang) => (lang === "ru" ? name : sections[name]);

/** Releases that the reader sees, newest first. A release without visible changes stays only in the data. */
const visible = ({ releases }) => releases.filter(({ entries }) => entries.length);

const lines = ({ entries }, sections, lang) =>
  [...entries]
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))
    .map((entry) => `- **${sectionName(sections, entry.section, lang)}${entry.type === "fixed" ? ` · ${WORDS[lang].fixed}` : ""}.** ${entry[lang]}`);

/** Links of the entries start at the folder of pages, links of a page start at the page. `from` is the folder of the page. */
export const changesMarkdown = (data, sections, lang, from = ".") =>
  visible(data).map((release) => `## ${heading(release, lang)}\n\n${lines(release, sections, lang).join("\n")}\n`).join("\n")
    .replace(/\]\(([^)]+)\)/g, (_, target) => `](${path.posix.relative(from, target)})`);

/** Names for the filter, only those that have entries. */
export const changeSections = (data, sections, lang) =>
  Object.keys(sections).filter((name) => data.releases.some(({ entries }) => entries.some(({ section }) => section === name))).map((name) => sectionName(sections, name, lang));

/** An Atom feed: one entry for a release. */
export function changesFeed(data, sections, { lang, title, page, feed }) {
  const releases = visible(data).slice(0, 50);
  const plain = (text) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replaceAll("**", "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${lang}">
<title>${escape(title)}</title>
<id>${feed}</id>
<link rel="self" href="${feed}"/>
<link href="${page}"/>
<updated>${releases[0]?.date ?? "1970-01-01"}T00:00:00Z</updated>
<author><name>${escape(title)}</name></author>
${releases.map((release) => `<entry><title>${escape(heading(release, lang))}</title><id>${page}?version=${release.component ? `${encodeURIComponent(release.component)}-` : ""}${release.version}</id><link href="${page}"/><updated>${release.date}T00:00:00Z</updated><content type="text">${escape(plain(lines(release, sections, lang).join("\n")))}</content></entry>`).join("\n")}
</feed>
`;
}
