import { english } from "./english.mjs";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { build } from "./build.mjs";

export async function product({
  name,
  url,
  target,
  folder,
  out,
  base,
  restricted,
  cards = {},
  glossary = [],
}) {
  const root = process.cwd();
  const stage = fs.mkdtempSync(path.join(root, ".markdoc-"));
  const content = path.join(stage, "pages"),
    assets = path.join(stage, "assets");
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  const anchors = new Map();
  const pages = new Map(),
    aliases = new Map();
  const internal = target === "internal";
  const groups = new Map();
  const asset = (src) => {
    const rel = path.posix.normalize("/" + src).slice(1);
    const from = path.join("static", rel);
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) return false;
    write(path.join(assets, rel), fs.readFileSync(from));
    return true;
  };
  try {
    write(
      path.join(assets, "mark.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#2458ba"/><path fill="white" d="M7 7h8v18H7zm10 0h8v18h-8z"/></svg>',
    );
    for (const file of fs.readdirSync(folder, { recursive: true }).sort()) {
      if (
        !/\.mdx?$/.test(file) ||
        (!internal && /^meta\//.test(file)) ||
        (/^clients\//.test(file) &&
          !(target === "burdenko" && file.startsWith("clients/burdenko/")))
      )
        continue;
      const source = fs
        .readFileSync(path.join(folder, file), "utf8")
        .replaceAll("\r", "");
      const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
      const data = front ? (yaml.load(front[1]) ?? {}) : {};
      if (data.draft) continue;
      const body = source.slice(front?.[0].length ?? 0);
      const id = file
        .replace(/\.mdx?$/, "")
        .replace(/(^|\/)README$/, "$1index");
      if (pages.has(id)) throw Error("Повтор страницы " + file);
      const title = String(
        data.title ||
          body.match(/^# (.+)/m)?.[1] ||
          data.sidebar_label ||
          id.split("/").at(-1),
      );
      const route =
        id === "index" ? "/" : base + id.replace(/\/index$/, "") + "/";
      for (const a of [
        file,
        id,
        id.replace(/\/index$/, ""),
        file.replace(/\.mdx?$/, ""),
        data.slug?.replace(/^\//, ""),
      ])
        if (a != null) aliases.set(a, route);
      for (const [, heading, anchor] of body.matchAll(
        /^#+ (.+?) +\{(?:\/\* )?#([\w-]+)(?: \*\/)?\}/gm,
      ))
        anchors.set(
          route + "#" + anchor,
          heading
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
            .replaceAll(" ", "-"),
        );
      if (path.basename(id) === path.basename(path.dirname(id)))
        aliases.set(path.dirname(id), route);
      pages.set(id, {
        body,
        title,
        description: data.description || title,
        route,
        file,
        position: data.sidebar_position ?? 1000,
      });
    }
    if (internal && fs.existsSync("static/contracts")) {
      const contracts = fs
        .readdirSync("static/contracts")
        .filter((f) => /\.ya?ml$/.test(f));
      if (contracts.length && !pages.has("api")) {
        aliases.set("api", base + "api/");
        pages.set("api", {
          title: "Справочник API",
          description: "Методы и пути запросов",
          file: "api.md",
          route: base + "api/",
          body: contracts
            .map((f) => {
              asset("/contracts/" + f);
              return (
                "## " + f + '\n\n{% openapi src="/contracts/' + f + '" /%}'
              );
            })
            .join("\n\n"),
        });
      }
    }
    if (!pages.has("index"))
      pages.set("index", {
        title: name,
        description: "Документация " + name,
        body:
          "# " +
          name +
          "\n\n" +
          [...pages.values()]
            .slice(0, 8)
            .map((p) => "- [" + p.title + "](" + p.route + ")")
            .join("\n"),
        file: "index.md",
        route: "/",
      });
    for (const [id, p] of [...pages].sort(
      (a, b) => a[1].position - b[1].position,
    )) {
      if (id !== "index") {
        const key = id.includes("/") ? id.split("/")[0] : "";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(id);
      }
      const link = (m, label, href) => {
        if (/^(https?:|mailto:|tel:)/i.test(href)) return m;
        const [a, hash] = href.split("#");
        const key = a.startsWith("/")
          ? a.replace(/^\/(?:(?:docs|handbook)\/)?/, "")
          : path.posix.join(path.dirname(id), a);
        if (
          internal &&
          /\.(json|docx)$/.test(key) &&
          !key.startsWith("..") &&
          fs.existsSync(path.join(folder, key))
        ) {
          write(
            path.join(assets, key),
            fs.readFileSync(path.join(folder, key)),
          );
          return label + "(/" + key + ")";
        }
        const route = !a
          ? p.route
          : aliases.get(key.replace(/\/$/, "").replace(/\.mdx?$/, ""));
        if (route)
          return (
            label +
            "(" +
            route +
            (hash ? "#" + (anchors.get(route + "#" + hash) ?? hash) : "") +
            ")"
          );
        if (a.startsWith("/") && asset(a)) return m;
        return m;
      };
      const body = p.body
        .split(/(^```[^\n]*\n[\s\S]*?^```[^\n]*)/gm)
        .map((part, i) => {
          if (i % 2) return part;
          return part
            .replace(/^ +:::/gm, ":::")
            .replace(/ *\{(?:\/\* )?#[\w-]+(?: \*\/)?\}/g, "")
            .replace(/<postgres:([^>]+)>/g, "`postgres:$1`")
            .replace(/\(PHONELY-IMAGE.md\)/g, "(phonely-image.md)")
            .replace(/(\S) +:::[ \t]*$/gm, "$1\n\n:::")
            .replace(
              /(?:^|(?<=;)[ \t]*)import\s+[^;]*?from\s+['"][^'"]+['"];?/gm,
              "",
            )
            .replace(/<PortalCardGrid\s+items=\{(\w+)\}\s*\/>/g, (_, k) => {
              if (!cards[k]) throw Error(k);
              return cards[k]
                .map(
                  (c) => "- [" + c.title + "](" + c.to + ") — " + c.description,
                )
                .join("\n");
            })
            .replace(/<GlossaryTable[^>]*\/>/g, () =>
              glossary
                .map((g) => "**" + g.term + "** — " + g.definition)
                .join("\n\n"),
            )
            .replace(/<CSVTable\s+url="([^"]+)"\s*\/>/g, (_, src) => {
              asset(src);
              return '{% csv src="' + src + '" /%}';
            })
            .replace(
              /<GoogleSheetTable\s+sheetId="([\w-]+)"\s+range="([^"]+)"\s*\/>/g,
              "[Таблица $2](https://docs.google.com/spreadsheets/d/$1/edit)",
            )
            .replace(/<TabItem[^>]*label="([^"]+)"[^>]*>/g, "\n### $1\n")
            .replace(/<\/?(?:Tabs|TabItem)\b[^>]*>/g, "")
            .replace(
              /^:::(\w+)(.*)$/gm,
              (_, kind, t) =>
                '{% callout type="' +
                ({
                  danger: "warning",
                  warning: "warning",
                  caution: "warning",
                  tip: "tip",
                }[kind] || "note") +
                '"' +
                (t.trim() ? " title=" + JSON.stringify(t.trim()) : "") +
                " %}",
            )
            .replace(/^:::\s*$/gm, "{% /callout %}\n")
            .replace(/<br\s*\/?>/gi, "{% br /%}")
            .replace(/(!?\[[^\]\n]*\])\(([^\s()]+)\)/g, link);
        })
        .join("");
      write(
        path.join(content, id + ".md"),
        "---\n" +
          yaml.dump({ title: p.title, description: p.description }) +
          "---\n" +
          (id === "index" && !/^# /m.test(body)
            ? "# " + p.title + "\n\n"
            : "") +
          body,
      );
    }
    const menu = [
      {
        title: "Документация",
        pages: [...groups].map(([key, ids]) => ({
          title: pages.get(key + "/index")?.title || key || "Обзор",
          pages: ids,
        })),
      },
    ];
    const result = await build({
      translations: [
        english({ pages, menu, stage, content, target, name, root }),
      ],
      lang: "ru",
      root,
      name,
      url,
      title: "Документация " + name,
      content: path.relative(root, content),
      base,
      menu,
      static: [path.relative(root, assets)],
      diagrams: "markdoc-diagrams",
      out,
      index: !restricted && target === "public",
      favicon: "/mark.svg",
    });
    console.log(name, target, result.pages);
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
