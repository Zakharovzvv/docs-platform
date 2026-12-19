import { createHash } from "node:crypto";
import Markdoc from "@markdoc/markdoc";
import { SEARCH } from "./icons.mjs";

const { Tag, nodes } = Markdoc;
const tokenizer = new Markdoc.Tokenizer({ allowComments: true });

export const diagramName = (source) => `${createHash("sha256").update(source.trim()).digest("hex").slice(0, 16)}.svg`;

/** Text of a node or of a rendered tag. */
export function plain(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node !== "object") return String(node);
  if (Array.isArray(node)) return node.map(plain).join("");
  if (node.type === "softbreak" || node.type === "hardbreak") return " ";
  return (node.attributes?.content ?? "") + (node.children ?? []).map(plain).join("");
}

/** Addresses of headings. The same rule as on GitHub, so old links keep working. */
export function slugger() {
  const used = new Map();
  return (text) => {
    const base = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "").replace(/ /g, "-") || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  };
}

export function parse(source, file) {
  const tokens = tokenizer.tokenize(source);
  for (const token of tokens) {
    // Markdoc drops the words after the language of a block. For a diagram they are its title.
    const title = token.type === "fence" && /^plantuml\s+(.+)$/.exec(token.info.trim());
    if (title) token.content = `' title: ${title[1]}\n${token.content}`;
  }
  return Markdoc.parse(tokens, { file });
}

export function diagramOf(content) {
  const [, title = "", source = content] = /^' title: (.+)\n([\s\S]*)$/.exec(content) ?? [];
  return { title, source };
}

const only = (node, type) => {
  const inline = node.children.length === 1 && node.children[0].type === "inline" ? node.children[0] : node;
  return inline.children.length === 1 && inline.children[0].type === type;
};

/**
 * The allowed vocabulary of a page. `page` gives the links, pictures and code of one page:
 * labels, link(href), image(src), darkOf(src), code(text, language), diagram(text), csv(src), svg(src), openapi(src), raw(html), slug(text).
 */
export function vocabulary(page) {
  const images = (src, attributes) => {
    const dark = page.darkOf(src);
    if (!dark) return [new Tag("img", { ...page.image(src), ...attributes }, [])];
    const className = attributes.class ? `${attributes.class} ` : "";
    return [[src, "light-only"], [dark, "dark-only"]].map(([file, theme]) => new Tag("img", { ...page.image(file), ...attributes, loading: "lazy", class: className + theme }, []));
  };
  const picture = (node, config) => {
    const { src, alt, title } = node.transformAttributes(config);
    return new Tag("figure", {}, [
      ...images(src, { alt: alt ?? "", loading: "lazy", decoding: "async", "data-zoom": "" }),
      ...(title ? [new Tag("figcaption", {}, [title])] : []),
    ]);
  };
  const anchor = (node, config) => new Tag("a", page.link(node.attributes.href), node.transformChildren(config));

  return {
    nodes: {
      document: { ...nodes.document, render: null },
      heading: {
        ...nodes.heading,
        transform(node, config) {
          const text = plain(node);
          const id = page.slug(text, node.attributes.level);
          const children = node.transformChildren(config);
          const link = new Tag("a", { class: "anchor", href: `#${id}`, "aria-label": page.labels.anchor(text) }, ["#"]);
          return new Tag(`h${node.attributes.level}`, { id }, node.attributes.level > 1 ? [...children, link] : children);
        },
      },
      link: { ...nodes.link, transform: anchor },
      image: { ...nodes.image, transform: picture },
      paragraph: {
        ...nodes.paragraph,
        transform(node, config) {
          const children = node.transformChildren(config);
          return only(node, "image") ? children : new Tag("p", {}, children);
        },
      },
      fence: {
        ...nodes.fence,
        transform(node) {
          const { content, language } = node.attributes;
          if (language === "plantuml") {
            const { title, src } = page.diagram(content);
            return new Tag("figure", { class: "diagram" }, [
              new Tag("img", { ...page.image(src), alt: title, loading: "lazy", "data-zoom": "" }, []),
              ...(title ? [new Tag("figcaption", {}, [title])] : []),
            ]);
          }
          return page.raw(page.code(content.replace(/\n$/, ""), language));
        },
      },
      table: {
        ...nodes.table,
        transform: (node, config) =>
          new Tag("div", { class: "table", tabindex: "0" }, [new Tag("table", {}, node.transformChildren(config))]),
      },
    },
    tags: {
      ...Markdoc.tags,
      callout: {
        attributes: { type: { type: String, default: "note", matches: ["note", "tip", "warning"] }, title: { type: String } },
        transform(node, config) {
          const { type, title } = node.transformAttributes(config);
          return new Tag("aside", { class: `callout ${type}` }, [
            ...(title ? [new Tag("p", { class: "callout-title" }, [title])] : []),
            ...node.transformChildren(config),
          ]);
        },
      },
      cards: {
        // A card written in one line is inline for the parser and gets wrapped into a paragraph. The grid needs the cards themselves.
        transform: (node, config) => new Tag("div", { class: "cards" }, [...node.walk()].filter(({ tag }) => tag === "card").map((card) => Markdoc.transform(card, config))),
      },
      card: {
        attributes: { title: { type: String, required: true }, href: { type: String, required: true } },
        transform(node, config) {
          const { title, href } = node.transformAttributes(config);
          return new Tag("a", { ...page.link(href), class: "card" }, [
            new Tag("strong", {}, [title]),
            new Tag("span", {}, [plain(node)]),
          ]);
        },
      },
      hero: {
        attributes: { title: { type: String, required: true }, art: { type: String } },
        transform(node, config) {
          const { title, art } = node.transformAttributes(config);
          const [lead, ...rest] = node.transformChildren(config).filter((child) => typeof child === "object");
          return new Tag("section", { class: "hero" }, [
            new Tag("div", { class: "hero-text" }, [
              new Tag("h1", {}, [title]),
              ...(lead ? [new Tag("div", { class: "lead" }, [lead])] : []),
              new Tag("button", { type: "button", class: "search-open wide", "data-search": "" }, [page.raw(SEARCH), new Tag("span", {}, [page.labels.searchWide]), new Tag("kbd", {}, ["⌘K"])]),
              ...(rest.length ? [new Tag("div", { class: "hero-more" }, rest)] : []),
            ]),
            ...(art ? [new Tag("div", { class: "hero-art" }, [page.raw(page.svg(art))])] : []),
          ]);
        },
      },
      drawing: {
        selfClosing: true,
        attributes: { src: { type: String, required: true }, alt: { type: String, required: true }, narrow: { type: String }, caption: { type: String } },
        transform(node, config) {
          const { src, narrow, alt, caption } = node.transformAttributes(config);
          const part = (file, name) => new Tag("div", { class: name }, [page.raw(page.svg(file))]);
          return new Tag("figure", { class: "drawing" }, [
            new Tag("div", { role: "img", "aria-label": alt }, narrow ? [part(src, "wide-only"), part(narrow, "narrow-only")] : [part(src)]),
            ...(caption ? [new Tag("figcaption", {}, [caption])] : []),
          ]);
        },
      },
      showcase: {
        transform(node, config) {
          const scenes = [...node.walk()].filter(({ tag }) => tag === "scene");
          return new Tag("div", { class: "showcase" }, scenes.map((scene, number) => {
            const { title, image, href, link, alt } = scene.transformAttributes(config);
            return new Tag("section", { class: "scene", ...(number ? {} : { "data-open": "" }) }, [
              new Tag("button", { type: "button", "aria-expanded": String(!number) }, [title]),
              new Tag("div", { class: "scene-text" }, [...scene.transformChildren(config), new Tag("p", {}, [new Tag("a", page.link(href), [link])])]),
              new Tag("div", { class: "scene-image" }, images(image, { alt })),
            ]);
          }));
        },
      },
      scene: {
        attributes: Object.fromEntries(["title", "image", "href", "link", "alt"].map((name) => [name, { type: String, required: true }])),
      },
      columns: { transform: (node, config) => new Tag("div", { class: "columns" }, [...node.walk()].filter(({ tag }) => tag === "column").map((column) => Markdoc.transform(column, config))) },
      column: {
        attributes: { title: { type: String, required: true }, href: { type: String, required: true } },
        transform(node, config) {
          const { title, href } = node.transformAttributes(config);
          return new Tag("section", {}, [new Tag("h3", {}, [new Tag("a", page.link(href), [title])]), ...node.transformChildren(config)]);
        },
      },
      br: { selfClosing: true, render: "br" },
      csv: {
        selfClosing: true,
        attributes: { src: { type: String, required: true } },
        transform(node) {
          const [head, ...rows] = page.csv(node.attributes.src);
          const line = (cells, cell) => new Tag("tr", {}, cells.map((text) => new Tag(cell, {}, [text])));
          return new Tag("div", { class: "table", tabindex: "0" }, [
            new Tag("table", {}, [
              new Tag("thead", {}, [line(head, "th")]),
              new Tag("tbody", {}, rows.map((row) => line(row, "td"))),
            ]),
          ]);
        },
      },
      openapi: {
        selfClosing: true,
        attributes: { src: { type: String, required: true } },
        transform: (node) => page.raw(page.openapi(node.attributes.src)),
      },
    },
  };
}

/** Errors of the vocabulary: unknown tags, wrong attributes, unclosed blocks. */
export const problems = (ast, config, file) =>
  Markdoc.validate(ast, config)
    .filter(({ error }) => ["critical", "error"].includes(error.level))
    .map(({ error, lines }) => `${file}:${(lines?.[0] ?? 0) + 1} ${error.message}`);

/** Paragraphs and list items that are too long to read at a glance. */
export function longTexts(ast, limit, file) {
  const found = [];
  for (const node of ast.walk()) {
    // Every tag inside a line is a text of its own.
    const text = ["inline", "tag"].includes(node.type) ? plain(node.children.filter(({ type, inline }) => type !== "tag" && inline)).trim() : "";
    if (text.length > limit) found.push(`${file}:${(node.lines?.[0] ?? 0) + 1} сплошной текст, знаков: ${text.length}, можно до ${limit}. Разбейте на шаги, список или таблицу: «${text.slice(0, 40)}…»`);
  }
  return found;
}

export const transform = Markdoc.transform;
export const html = Markdoc.renderers.html;
export { Tag };
