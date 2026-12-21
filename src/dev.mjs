import { createReadStream, existsSync, statSync, watch } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { build, loadConfig } from "./build.mjs";

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".md": "text/markdown", ".txt": "text/plain", ".xml": "application/xml", ".csv": "text/csv", ".yaml": "text/yaml" };

/** Point the reader at adjacent development servers without changing published URLs. */
function localLinks(config) {
  const origins = JSON.parse(process.env.DOCS_DEV_ORIGINS || "{}");
  if (!Object.keys(origins).length) return;
  for (const edition of [config, ...(config.translations ?? [])]) {
    for (const link of [edition.site, ...(edition.help ?? []), ...(edition.footer ?? [])]) {
      if (!link?.href || !/^https?:\/\//.test(link.href)) continue;
      const { origin, pathname, search, hash } = new URL(link.href);
      if (origins[origin]) link.href = new URL(origins[origin]).origin + pathname + search + hash;
    }
  }
}

export async function dev(file, port) {
  let config = await loadConfig(file);
  const out = `${config.out}-dev`;
  const pages = new Set();
  const run = async () => {
    try {
      config = await loadConfig(file);
      localLinks(config);
      const started = Date.now();
      const { pages: count } = await build(config, { out, reload: "\nnew EventSource('/_reload').onmessage=()=>location.reload();\n" });
      console.log(`Собрано страниц: ${count}, ${Date.now() - started} мс`);
      for (const page of pages) page.write("data: 1\n\n");
    } catch (error) {
      console.error(error.message);
    }
  };
  await run();

  let timer;
  const later = () => (clearTimeout(timer), (timer = setTimeout(run, 120)));
  for (const item of [path.resolve(file), ...[config.content, ...(config.translations ?? []).map(({ content }) => content), config.diagrams, ...config.static].map((dir) => path.join(config.root, dir))])
    if (existsSync(item)) watch(item, { recursive: true }, later);

  createServer((request, response) => {
    if (request.url === "/_reload") {
      response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
      pages.add(response);
      return request.on("close", () => pages.delete(response));
    }
    const root = path.resolve(config.root, out);
    let target = path.join(root, path.normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname)));
    if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
    const found = target.startsWith(root) && existsSync(target);
    if (!found) target = path.join(root, /^\/en\//.test(request.url) ? "en" : "", "404.html");
    const type = TYPES[path.extname(target)] ?? "application/octet-stream";
    response.writeHead(found ? 200 : 404, { "content-type": /text|json|xml|script/.test(type) ? `${type}; charset=utf-8` : type, "cache-control": "no-store" });
    createReadStream(target).on("error", () => response.end()).pipe(response);
  }).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
}
