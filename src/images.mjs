import { readFileSync } from "node:fs";

/** Width and height of a picture, so that the page does not jump while it loads. */
export function size(file) {
  const data = readFileSync(file);
  if (data.toString("latin1", 1, 4) === "PNG") return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  if (data.toString("latin1", 8, 12) === "WEBP") {
    const kind = data.toString("latin1", 12, 16);
    if (kind === "VP8X") return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
    if (kind === "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  const svg = /<svg[^>]*\swidth="([\d.]+)(?:px)?"[^>]*\sheight="([\d.]+)(?:px)?"|<svg[^>]*\sheight="([\d.]+)(?:px)?"[^>]*\swidth="([\d.]+)(?:px)?"/.exec(
    data.toString("utf8", 0, 2000),
  );
  if (svg) return { width: Math.round(svg[1] ?? svg[4]), height: Math.round(svg[2] ?? svg[3]) };
  return {};
}
