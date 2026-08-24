import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const productDirectory = path.join(root, "public", "images", "products");
const products = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "products.json"), "utf8"));
const write = process.argv.includes("--write");
const activeProductImages = new Set(products.flatMap((product) => product.images));
const productFiles = fs.readdirSync(productDirectory)
  .filter((filename) => /\.(avif|webp|png|jpe?g)$/i.test(filename))
  .map((filename) => `/images/products/${filename}`);
const unreferencedProductImages = productFiles.filter((image) => !activeProductImages.has(image));

// These are stock Next starter assets. They are not referenced by application
// source and must not be copied to the published static site.
const unusedStarterSvgs = ["file.svg", "globe.svg", "next.svg", "vercel.svg", "window.svg"]
  .map((filename) => path.join(root, "public", filename))
  .filter((file) => fs.existsSync(file));

if (write) {
  for (const image of unreferencedProductImages) {
    const target = path.join(root, "public", image);
    if (!target.startsWith(`${productDirectory}${path.sep}`)) throw new Error(`refusing to remove outside product media: ${target}`);
    fs.unlinkSync(target);
  }
  for (const target of unusedStarterSvgs) fs.unlinkSync(target);
}

console.log(JSON.stringify({
  mode: write ? "write" : "dry-run",
  unreferencedProductImages,
  unusedStarterSvgs: unusedStarterSvgs.map((file) => path.relative(root, file).replaceAll("\\", "/")),
}, null, 2));
