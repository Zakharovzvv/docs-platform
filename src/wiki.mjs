import {
  parse,
  vocabulary,
  problems,
  transform,
  Tag,
  slugger,
} from "./vocabulary.mjs";

// No filesystem, HTML injection, templates, external images or network in the editor.
export function wikiTree(source, resolve) {
  const ast = parse(source, "wiki");
  const config = vocabulary({
    labels: { anchor: (text) => "Ссылка на раздел " + text },
    slug: slugger(),
    link: (href) => ({ href: resolve(href) }),
    raw: (tag) => tag,
    code: (text) => new Tag("pre", {}, [new Tag("code", {}, [text])]),
  });
  const allowed = new Set(["callout", "cards", "card", "br"]);
  for (const node of ast.walk()) {
    if (
      node.type === "image" ||
      node.type === "variable" ||
      node.type === "function" ||
      (node.type === "tag" && !allowed.has(node.tag)) ||
      (node.type === "fence" && node.attributes.language === "plantuml")
    )
      throw Error("Этот блок недоступен в вики");
  }
  const errors = problems(ast, config, "wiki");
  if (errors.length) throw Error(errors.join("\n"));
  return transform(ast, config);
}
