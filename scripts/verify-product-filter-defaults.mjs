import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "src", "components", "product", "ProductFilters.tsx"), "utf8");

assert.match(source, /const priceCeiling = Math\.max\(\.\.\.mediaReadyProducts\.map\(\(product\) => product\.price\), 0\);/, "Price ceiling must be derived from the catalogue");
assert.match(source, /useState<\[number, number\]>\(\[0, priceCeiling\]\)/, "The initial price filter must include every product");
assert.match(source, /max=\{priceCeiling\}/, "The range input must let shoppers reach the catalogue maximum");

console.log("Product filter default ceiling is catalogue-derived.");
