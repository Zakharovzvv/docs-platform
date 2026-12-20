import { createHash } from "node:crypto";
export * from "./vocabulary.mjs";
export const diagramName = (source) =>
  `${createHash("sha256").update(source.trim()).digest("hex").slice(0, 16)}.svg`;
