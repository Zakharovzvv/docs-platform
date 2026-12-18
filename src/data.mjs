import yaml from "js-yaml";

export const escape = (text) =>
  String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function parseCsv(text) {
  const rows = [[]];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\n+$/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') (cell += '"'), i++;
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") rows.at(-1).push(cell), (cell = "");
    else if (c === "\n") rows.at(-1).push(cell), (cell = ""), rows.push([]);
    else cell += c;
  }
  rows.at(-1).push(cell);
  return rows;
}

const METHODS = ["get", "post", "put", "patch", "delete"];
/** Operations of an OpenAPI contract, grouped by tag. */
export function openapiList(text) {
  const contract = yaml.load(text);
  const groups = new Map();
  for (const [path, operations] of Object.entries(contract.paths ?? {}))
    for (const method of METHODS) {
      const operation = operations[method];
      if (!operation) continue;
      const tag = operation.tags?.[0] ?? "API";
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag).push({ method, path, text: operation.summary ?? operation.operationId ?? "" });
    }
  return [...groups]
    .map(
      ([tag, list]) =>
        `<details class="operations"><summary>${escape(tag)} <small>${list.length}</small></summary><ul>${list
          .map((o) => `<li><b class="${o.method}">${o.method.toUpperCase()}</b> <code>${escape(o.path)}</code> ${escape(o.text)}</li>`)
          .join("")}</ul></details>`,
    )
    .join("");
}

/** Splits the front matter from the text of a page. */
export function frontmatter(source, file) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source.replace(/\r\n/g, "\n"));
  if (!match) throw new Error(`${file}: нет блока с title и description в начале`);
  const data = yaml.load(match[1]) ?? {};
  // Keep the line numbers of the file in the messages about errors.
  return { data, body: "\n".repeat(match[0].split("\n").length - 1) + source.replace(/\r\n/g, "\n").slice(match[0].length) };
}
