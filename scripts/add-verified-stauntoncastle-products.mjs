import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src", "data", "products.json");
const imageDirectory = path.join(root, "public", "images", "products");
const write = process.argv.includes("--write");

// Intentionally one colourway / finish per design: this broadens the catalogue
// without introducing near-identical sibling SKUs.
const selections = [
  ["regal-series-premium-staunton-4a-chess-set", "RB-CS-N001", "chess-sets"],
  ["1962-soviet-championship-inspired-chess-board-antiqued-boxwood-ebony-look-square-size-63-mm", "RB-GR-N001", "game-room"],
  ["1849-early-version-reproduced-4-4-chess-set-in-original-aged-antiqued-boxwood-ebony", "RB-CS-N002", "chess-sets"],
  ["chariot-of-selene-series-4-4-luxury-staunton-chessmen-in-distressed-boxwood-and-ebony-wood", "RB-A-N001", "accessories"],
  ["leningrad-series-4-luxury-staunton-chess-set-in-lacquered-black-burnt-boxwood", "RB-CS-N003", "chess-sets"],
  ["the-fischer-dubrovnik-1970-upgraded-version-chess-set-in-padouk-natural-boxwood", "RB-CS-N004", "chess-sets"],
  ["william-leuchars-series-1849-historical-reproduction-3-5-chess-set-natural-boxwood-ebony", "RB-CS-N005", "chess-sets"],
  ["reproduction-bcc-1900-01-edition-staunton-stroud-club-size-4-4-natural-boxwood-ebony-chessmen", "RB-A-N002", "accessories"],
  ["antique-look-in-matt-finish-chess-board-with-square-size-2-25-x-2-25-square-size-in-antiqued-box-wood-and-ebony-wood-look", "RB-GR-N002", "game-room"],
  ["fierce-series-chess-set-4-king-height-ebony-boxwood", "RB-CS-N006", "chess-sets"],
  ["soviet-ussr-1970-reproduced-4-chess-set-in-ebony-and-antiqued-boxwood", "RB-CS-N007", "chess-sets"],
  ["anglo-persian-4-75-luxury-chess-set-by-mandeep-saggu-in-ebony-and-antiqued-boxwood", "RB-CS-N008", "chess-sets"],
  ["17th-olympiad-havana-1966-circa-reproduction-3-78-staunton-chessmen-ebony-distressed-boxwood", "RB-A-N003", "accessories"],
];

const products = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const existingUrls = new Set(products.map((product) => product.sourceUrl));
const claimedHashes = new Set();

for (const product of products) {
  for (const image of product.images) {
    if (!image.startsWith("/images/products/")) continue;
    const imagePath = path.join(root, "public", image);
    if (fs.existsSync(imagePath)) {
      claimedHashes.add(crypto.createHash("sha256").update(fs.readFileSync(imagePath)).digest("hex"));
    }
  }
}

const plainText = (html) => html
  .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, " ")
  .replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&#39;/g, "'")
  .replace(/&quot;/gi, '"')
  .replace(/\s+/g, " ")
  .trim();

const extractDescription = (html, title) => {
  const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => plainText(match[1]))
    .filter((text) => text.length >= 80 && !/duty and taxes|worldwide free shipping|listing template/i.test(text));
  const description = paragraphs[0] || plainText(html) || title;
  return description.slice(0, 700);
};

const toHttps = (url) => url.startsWith("//") ? `https:${url}` : url.replace(/^http:/, "https:");

const extensionFor = (contentType) => {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  return "jpg";
};

async function fetchSourceProduct(handle) {
  const response = await fetch(`https://www.stauntoncastle.com/products/${handle}.js`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardCatalog/1.0)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`source product returned ${response.status}`);
  return response.json();
}

async function fetchOfficialPrimaryImage(sourceProduct) {
  const sourceUrl = sourceProduct.featured_image || sourceProduct.images?.[0];
  if (!sourceUrl) return null;
  const response = await fetch(toHttps(sourceUrl), {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardCatalog/1.0)" },
    signal: AbortSignal.timeout(20_000),
  });
  const contentType = response.headers.get("content-type") || "";
  if (!response.ok || !contentType.startsWith("image/")) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength < 5_000) return null;
  return {
    buffer,
    hash: crypto.createHash("sha256").update(buffer).digest("hex"),
    extension: extensionFor(contentType),
  };
}

const added = [];
const skipped = [];
fs.mkdirSync(imageDirectory, { recursive: true });

// Shopify product JSON can be comparatively slow behind bot protection. Fetch
// the independent product records concurrently; image hashes are still claimed
// in the deterministic order below.
const sourceRecords = new Map();
await Promise.all(selections.map(async ([handle]) => {
  try {
    sourceRecords.set(handle, { sourceProduct: await fetchSourceProduct(handle) });
  } catch (error) {
    sourceRecords.set(handle, { error: error instanceof Error ? error.message : String(error) });
  }
}));

const imageRecords = new Map();
await Promise.all(selections.map(async ([handle]) => {
  const record = sourceRecords.get(handle);
  if (!record?.sourceProduct) return;
  try {
    imageRecords.set(handle, { image: await fetchOfficialPrimaryImage(record.sourceProduct) });
  } catch (error) {
    imageRecords.set(handle, { error: error instanceof Error ? error.message : String(error) });
  }
}));

for (const [handle, id, category] of selections) {
  const sourceUrl = `https://www.stauntoncastle.com/products/${handle}`;
  if (existingUrls.has(sourceUrl)) {
    skipped.push({ id, handle, reason: "already listed" });
    continue;
  }

  try {
    const record = sourceRecords.get(handle);
    if (!record?.sourceProduct) throw new Error(record?.error || "source product unavailable");
    const sourceProduct = record.sourceProduct;
    const imageRecord = imageRecords.get(handle);
    if (!imageRecord?.image) {
      skipped.push({ id, handle, reason: imageRecord?.error || "official primary image unavailable" });
      continue;
    }
    const image = imageRecord.image;
    if (claimedHashes.has(image.hash)) {
      skipped.push({ id, handle, reason: "official primary image already used" });
      continue;
    }

    const filename = `${id}-primary.${image.extension}`;
    const imagePath = path.join(imageDirectory, filename);
    if (fs.existsSync(imagePath)) throw new Error(`refusing to overwrite ${filename}`);

    const product = {
      id,
      slug: sourceProduct.handle,
      title: sourceProduct.title,
      description: extractDescription(sourceProduct.description || "", sourceProduct.title),
      category,
      price: sourceProduct.price / 100,
      ...(sourceProduct.compare_at_price ? { compareAtPrice: sourceProduct.compare_at_price / 100 } : {}),
      images: [`/images/products/${filename}`],
      sourceUrl,
      sourceSite: "stauntoncastle",
      specifications: {},
      tags: [category, "stauntoncastle", "collector"],
      giftEligible: true,
    };

    if (write) fs.writeFileSync(imagePath, image.buffer);
    claimedHashes.add(image.hash);
    products.push(product);
    existingUrls.add(sourceUrl);
    added.push({ id, title: product.title, image: product.images[0], sourceUrl });
  } catch (error) {
    skipped.push({ id, handle, reason: error instanceof Error ? error.message : String(error) });
  }
}

if (write) fs.writeFileSync(dataPath, `${JSON.stringify(products, null, 2)}\n`);

console.log(JSON.stringify({ mode: write ? "write" : "dry-run", added, skipped }, null, 2));
