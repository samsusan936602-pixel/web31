import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const products = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "products.json"), "utf8"));

const duplicateProductIds = [...new Set(products.map((product) => product.id))].filter(
  (id) => products.filter((product) => product.id === id).length > 1
);

const missingLocalImages = products.flatMap((product) =>
  product.images
    .filter((image) => image.startsWith("/images/"))
    .filter((image) => !fs.existsSync(path.join(root, "public", image)))
    .map((image) => ({ id: product.id, image }))
);

const nonLocalImages = products.flatMap((product) =>
  product.images
    .filter((image) => !image.startsWith("/images/"))
    .map((image) => ({ id: product.id, image }))
);

const mediaReferences = new Map();
const mediaHashes = new Map();
for (const product of products) {
  for (const image of product.images) {
    const references = mediaReferences.get(image) || [];
    references.push(product.id);
    mediaReferences.set(image, references);

    const buffer = fs.readFileSync(path.join(root, "public", image));
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");
    const hashedReferences = mediaHashes.get(hash) || [];
    hashedReferences.push({ id: product.id, image });
    mediaHashes.set(hash, hashedReferences);
  }
}

const reusedMediaPaths = [...mediaReferences.entries()]
  .filter(([, references]) => new Set(references).size > 1)
  .map(([image, references]) => ({ image, productIds: [...new Set(references)] }));

const reusedMediaContent = [...mediaHashes.values()]
  .filter((references) => new Set(references.map(({ id }) => id)).size > 1)
  .map((references) => ({ productIds: [...new Set(references.map(({ id }) => id))], images: references.map(({ image }) => image) }));

const report = { duplicateProductIds, missingLocalImages, nonLocalImages, reusedMediaPaths, reusedMediaContent };
console.log(JSON.stringify(report, null, 2));

assert.equal(duplicateProductIds.length, 0, "Products must have unique IDs");
assert.equal(missingLocalImages.length, 0, "Every local product image path must exist");
assert.equal(nonLocalImages.length, 0, "Product media must remain localized");
assert.equal(reusedMediaPaths.length, 0, "A product image path may not be used by multiple products");
assert.equal(reusedMediaContent.length, 0, "Image bytes may not be reused by multiple products");
