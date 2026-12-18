#!/usr/bin/env node
import { build, loadConfig } from "../src/build.mjs";
import { dev } from "../src/dev.mjs";
import { drawDiagrams } from "../src/diagrams.mjs";

const [command, ...rest] = process.argv.slice(2);
const port = rest.includes("--port") ? Number(rest.splice(rest.indexOf("--port"), 2)[1]) : 3000;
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
  } else {
    console.log("docs-platform build|dev|diagrams [docs.config.mjs …] [--port 3000]");
    process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
