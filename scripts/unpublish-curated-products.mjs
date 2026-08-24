import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src", "data", "products.json");
const products = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const unpublished = products.filter((product) => product.sourceSite === "curated");
const retained = products.filter((product) => product.sourceSite !== "curated");

console.log(JSON.stringify({
  unpublishedCount: unpublished.length,
  unpublished: unpublished.map(({ id, slug, title }) => ({ id, slug, title })),
  retainedCount: retained.length,
}, null, 2));

if (process.argv.includes("--write")) {
  fs.writeFileSync(dataPath, `${JSON.stringify(retained, null, 2)}\n`);
}
