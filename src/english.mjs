import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { parse, plain, slugger } from "./markdown.mjs";
import { frontmatter } from "./data.mjs";

function headings(body) {
  const slug = slugger();
  return [...parse(body, "page").walk()]
    .filter((n) => n.type === "heading")
    .map((n) => slug(plain(n)));
}

// The source edition owns the URL space. Resolve translated headings by position.
export function english({
  pages,
  menu,
  stage,
  content,
  target,
  name,
  base,
  root,
}) {
  const destination = path.join(stage, "en");
  const titles = { Документация: "Documentation", Обзор: "Overview" };
  const translations = new Map();
  for (const [id, p] of pages) {
    const file = path.join(root, "markdoc-en", target, id + ".md");
    const body = fs.readFileSync(file, "utf8").trim();
    const title = body.match(/^# (.+)/)?.[1]?.trim();
    if (!title) throw Error("Missing English title: " + file);
    const original = frontmatter(
      fs.readFileSync(path.join(content, id + ".md"), "utf8"),
      id,
    ).body;
    const sourceIds = headings(original),
      englishIds = headings(body);
    const anchors = new Map(
      sourceIds.map((key, i) => [
        key,
        englishIds[i + englishIds.length - sourceIds.length],
      ]),
    );
    titles[p.title] = title;
    translations.set(p.route, { id, title, body, anchors });
  }
  for (const { id, title, body } of translations.values()) {
    const file = path.join(destination, id + ".md");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const localized = body
      .split(/(^```[^\n]*\n[\s\S]*?^```[^\n]*)/gm)
      .map((part, i) =>
        i % 2
          ? part
          : part.replace(
              /\]\((\/[^\s)#]*)(?:#([^\s)]+))?\)/g,
              (m, route, hash) => {
                const page = translations.get(route);
                if (!page) return m;
                return (
                  "](/en" +
                  route +
                  (hash
                    ? "#" + (page.anchors.get(decodeURI(hash)) ?? hash)
                    : "") +
                  ")"
                );
              },
            ),
      )
      .join("");
    fs.writeFileSync(
      file,
      "---\n" +
        yaml.dump({ title, description: title }) +
        "---\n" +
        localized +
        "\n",
    );
  }
  for (const group of menu[0].pages)
    titles[group.title] ??= group.title
      .replaceAll("-", " ")
      .replace(/^./, (s) => s.toUpperCase());
  return {
    lang: "en",
    title: name + " documentation",
    content: path.relative(root, destination),
    menuTitles: titles,
  };
}
