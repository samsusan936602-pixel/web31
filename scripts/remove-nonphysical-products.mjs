import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src", "data", "products.json");
const imageDirectory = path.join(root, "public", "images", "products");
const write = process.argv.includes("--write");
const nonPhysicalTitles = new Set([
  "Typical Caro-Kann Main line with 3.Nc3 dxe4 4.Nxe4",
  "Pan Inspector: A Chess Biography of Yuri Sakharov",
]);
const products = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const removed = products.filter((product) => nonPhysicalTitles.has(product.title));

if (removed.length !== 2) {
  throw new Error(`Expected exactly 2 non-physical books, found ${removed.length}`);
}

const retained = products.filter((product) => !nonPhysicalTitles.has(product.title));
const retainedImages = new Set(retained.flatMap((product) => product.images));
const orphanedImages = fs.readdirSync(imageDirectory)
  .filter((filename) => /\.(avif|webp|png|jpe?g)$/i.test(filename))
  .map((filename) => `/images/products/${filename}`)
  .filter((image) => !retainedImages.has(image));

if (write) {
  fs.writeFileSync(dataPath, `${JSON.stringify(retained, null, 2)}\n`);
  for (const image of orphanedImages) {
    const target = path.resolve(root, "public", `.${image}`);
    if (!target.startsWith(`${imageDirectory}${path.sep}`)) {
      throw new Error(`Refusing to remove outside product media: ${target}`);
    }
    fs.unlinkSync(target);
  }
}

console.log(JSON.stringify({
  mode: write ? "write" : "dry-run",
  removed: removed.map(({ id, title, images }) => ({ id, title, images })),
  orphanedImages,
  retainedProductCount: retained.length,
}, null, 2));
