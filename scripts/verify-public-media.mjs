import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDirectory = path.join(root, "public");
const rasterPattern = /\.(avif|webp|png|jpe?g)$/i;

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}

const files = walk(publicDirectory);
const rasterFiles = files.filter((file) => rasterPattern.test(file));
const publicSvgFiles = files.filter((file) => file.toLowerCase().endsWith(".svg"));
const hashes = new Map();

for (const file of rasterFiles) {
  const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  const paths = hashes.get(hash) || [];
  paths.push(`/${path.relative(publicDirectory, file).replaceAll("\\", "/")}`);
  hashes.set(hash, paths);
}

const duplicateContentGroups = [...hashes.values()].filter((paths) => paths.length > 1);
const report = {
  publicRasterFiles: rasterFiles.length,
  duplicateContentGroups,
  publicSvgFiles: publicSvgFiles.map((file) => `/${path.relative(publicDirectory, file).replaceAll("\\", "/")}`),
};
console.log(JSON.stringify(report, null, 2));

assert.equal(duplicateContentGroups.length, 0, "Public raster images must not reuse identical bytes");
assert.equal(publicSvgFiles.length, 0, "Public promotional SVG assets are not permitted");
