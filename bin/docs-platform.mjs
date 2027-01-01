#!/usr/bin/env node
import { build, loadConfig } from "../src/build.mjs";
import { dev } from "../src/dev.mjs";
import { drawDiagrams } from "../src/diagrams.mjs";
import { reportText, updateChanges } from "../src/describe.mjs";

const [command, ...rest] = process.argv.slice(2);
const option = (name) => (rest.includes(name) ? rest.splice(rest.indexOf(name), 2)[1] : undefined);
const port = Number(option("--port") ?? 3000);
const next = option("--next");
const head = option("--head");
const reuse = option("--reuse");
const files = rest.length ? rest : ["docs.config.mjs"];

try {
  if (command === "build") {
    for (const file of files) {
      const { pages, out } = await build(await loadConfig(file));
      console.log(`Собрано страниц: ${pages} → ${out}`);
    }
  } else if (command === "dev") await dev(files[0], port);
  else if (command === "diagrams") {
    const { drawn, all } = drawDiagrams(await Promise.all(files.map(loadConfig)));
    console.log(`Схем: ${all}, нарисовано заново: ${drawn}`);
  } else if (command === "changes") console.log(reportText(await updateChanges(await loadConfig(files[0]), { next, head, reuse })));
  else {
    console.log("docs-platform build|dev|diagrams|changes [docs.config.mjs …] [--port 3000] [--next 1.2.0] [--head main] [--reuse changes.json]");
    process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
