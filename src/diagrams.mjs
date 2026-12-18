import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { frontmatter } from "./data.mjs";
import { diagramName, diagramOf, parse } from "./markdown.mjs";

/** Draws the diagrams of several sites with the local PlantUML and removes the ones that nobody uses. */
export function drawDiagrams(configs) {
  const wanted = new Map();
  for (const { root, content } of configs)
    for (const name of readdirSync(path.join(root, content), { recursive: true }).filter((file) => file.endsWith(".md"))) {
      const { body } = frontmatter(readFileSync(path.join(root, content, name), "utf8"), name);
      for (const node of parse(body, name).walk())
        if (node.type === "fence" && node.attributes.language === "plantuml") {
          const { source } = diagramOf(node.attributes.content);
          wanted.set(diagramName(source), source);
        }
    }
  const dir = path.join(configs[0].root, configs[0].diagrams);
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) if (!wanted.has(name)) rmSync(path.join(dir, name));
  let drawn = 0;
  for (const [name, source] of wanted) {
    const file = path.join(dir, name);
    if (existsSync(file)) continue;
    const result = spawnSync("plantuml", ["-tsvg", "-nometadata", "-pipe"], { input: source, encoding: "utf8" });
    if (result.error) throw new Error("Для схем нужен PlantUML: brew install plantuml");
    if (result.status) throw new Error(`Схема не нарисована:\n${result.stderr || result.stdout}\n${source}`);
    // Without a fallback a computer that lacks the font shows a serif one.
    writeFileSync(file, `${result.stdout.trim().replace(/font-family="(?!sans-serif|monospace)([^",]+)"/g, 'font-family="$1, Arial, sans-serif"')}\n`);
    drawn++;
  }
  return { drawn, all: wanted.size };
}
