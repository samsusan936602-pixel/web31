import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src", "data", "products.json");
const imageDirectory = path.join(root, "public", "images", "products");
const write = process.argv.includes("--write");
const targetCount = 24;

// One product per named design family. The last six entries are fallbacks for
// a discontinued source; the importer stops once the 24-item target is met.
const selections = [
  ["vintage-continental-club-reproduction-3-25-ebony-original-aged-look-boxwood-chess-set", "RB-CS-E001", "chess-sets", "vintage continental club"],
  ["dubrovnik-1950-vintage-reproduction-3-75-chess-set-in-natural-boxwood-golden-rosewood", "RB-CS-E002", "chess-sets", "dubrovnik 1950"],
  ["soviet-ussr-moscow-1925-historical-reproduced-4-chess-set-in-ebony-natural-boxwood", "RB-CS-E003", "chess-sets", "moscow 1925"],
  ["the-grand-merlin-series-4-4-luxury-staunton-chess-set-in-genuine-ebony-boxwood", "RB-CS-E004", "chess-sets", "grand merlin"],
  ["early-old-vienna-style-coffee-house-1900-reproduction-4-5-antiqued-boxwood-ebony-wood-chess-set", "RB-CS-E005", "chess-sets", "early vienna coffee house"],
  ["fischer-spassky-1972-world-championship-3-75-distressed-boxwood-mahogany-stained-chessmen", "RB-CS-E006", "chess-sets", "fischer spassky 1972"],
  ["b-company-reproduced-staunton-4-4-chess-set-in-distressed-boxwood-and-mahogany", "RB-CS-E007", "chess-sets", "b and company"],
  ["javis-series-luxury-staunton-4-4-chess-set-in-boxwood-and-padouk-wood", "RB-CS-E008", "chess-sets", "javis"],
  ["the-roman-britons-artisans-series-4-4-luxury-staunton-chess-set-in-african-padouk-boxwood", "RB-CS-E009", "chess-sets", "roman britons"],
  ["anderson-1855-60-reproduced-4-4-staunton-chessmen-in-distressed-boxwood-ebony", "RB-CS-E010", "chess-sets", "anderson 1855"],
  ["morphy-cooke-1849-50-vintage-4-4-reproduction-chess-set-in-non-antiqued-mahogany-stained-boxwood", "RB-CS-E011", "chess-sets", "morphy cooke"],
  ["walter-grimshaw-1854-reproduced-staunton-3-5-distressed-mahogany-stained-boxwood-chessmen", "RB-CS-E012", "chess-sets", "walter grimshaw"],
  ["the-1951-1954-ceska-klubovka-fide-tournament-czech-reproduced-chessmen-in-distressed-mahogany-stained-boxwood-4-0-king", "RB-CS-E013", "chess-sets", "ceska klubovka"],
  ["reproduction-vintage-1930-german-knubbel-3-5-chess-set-in-antique-and-red-stained-box-wood", "RB-CS-E014", "chess-sets", "german knubbel"],
  ["zagreb-59-series-3-75-luxury-chessmen-in-natural-boxwood-mahogany-gilded", "RB-A-E001", "accessories", "zagreb 59"],
  ["jaques-zukertort-1875-reproduction-library-3-5-chessmen-in-original-aged-antique-look-mahogany-gilded-boxwood", "RB-A-E002", "accessories", "jaques zukertort"],
  ["henri-chavet-reproduced-chess-set-in-aged-antiqued-and-mahogany-gilded-boxwood-3-75-king-height", "RB-A-E003", "accessories", "henri chavet"],
  ["commemorative-signature-series-3-625-staunton-chessmen-by-in-antiqued-boxwood-ebony", "RB-A-E004", "accessories", "commemorative signature"],
  ["over-stamped-series-3-5-reproduction-chessman-in-antiqued-boxwood-ebony", "RB-A-E005", "accessories", "over stamped"],
  ["grand-collection-signature-series-luxury-staunton-chess-pieces-in-padouk-boxwood-king-size-4-4", "RB-A-E006", "accessories", "grand collection signature"],
  ["luxury-chess-board-2-25-square-made-in-burl-rosewood-burl-maple-wood", "RB-GR-E001", "game-room", "burl rosewood board"],
  ["chess-board-with-chess-pieces-storage-in-walnut", "RB-GR-E002", "game-room", "walnut storage board"],
  ["luxury-mahogany-storage-box-for-luxury-chess-pieces", "RB-GR-E003", "game-room", "mahogany storage box"],
  ["wooden-storage-box-for-4-king-height-chess-set-in-maple-wood", "RB-GR-E004", "game-room", "maple storage box"],
  ["the-austrian-coffehouse-series-luxury-4-chessmen-in-natural-boxwood-ebony", "RB-CS-E015", "chess-sets", "austrian coffeehouse"],
  ["the-herman-steiner-commemorative-series-chess-pieces-in-antiqued-boxwood-and-ebony-5-0-king", "RB-CS-E016", "chess-sets", "herman steiner"],
  ["the-arthurian-series-4-4-luxury-artisan-ebony-wood-chess-pieces", "RB-CS-E017", "chess-sets", "arthurian"],
  ["tristan-series-luxury-staunton-chess-pieces-in-blood-rose-wood-king-size-4", "RB-CS-E018", "chess-sets", "tristan"],
  ["chess-presentation-coffer-for-3-75-king-height-chess-set", "RB-A-E007", "accessories", "presentation coffer"],
  ["chess-board-with-square-size-2-5-in-african-padouk-and-box-wood-look", "RB-GR-E005", "game-room", "padouk board"],
];

const products = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const existingUrls = new Set(products.map((product) => product.sourceUrl));
const existingIds = new Set(products.map((product) => product.id));
const claimedHashes = new Set();

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}

for (const file of walk(path.join(root, "public")).filter((file) => /\.(avif|webp|png|jpe?g)$/i.test(file))) {
  claimedHashes.add(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"));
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
  return (paragraphs[0] || plainText(html) || title).slice(0, 700);
};

const toHttps = (url) => url.startsWith("//") ? `https:${url}` : url.replace(/^http:/, "https:");
const extensionFor = (contentType) => contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";

async function fetchSourceProduct(handle) {
  const response = await fetch(`https://www.stauntoncastle.com/products/${handle}.js`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardCatalog/1.0)" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`source product returned ${response.status}`);
  return response.json();
}

async function fetchOfficialPrimaryImage(sourceProduct) {
  const sourceImage = sourceProduct.featured_image || sourceProduct.images?.[0];
  if (!sourceImage) throw new Error("official primary image unavailable");
  const response = await fetch(toHttps(sourceImage), {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardCatalog/1.0)" },
    signal: AbortSignal.timeout(25_000),
  });
  const contentType = response.headers.get("content-type") || "";
  if (!response.ok || !contentType.startsWith("image/")) throw new Error("official primary image unavailable");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength < 5_000) throw new Error("official primary image too small");
  return { buffer, hash: crypto.createHash("sha256").update(buffer).digest("hex"), extension: extensionFor(contentType) };
}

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

const added = [];
const skipped = [];
const seenFamilies = new Set();
fs.mkdirSync(imageDirectory, { recursive: true });

for (const [handle, id, category, family] of selections) {
  if (added.length === targetCount) break;
  const sourceUrl = `https://www.stauntoncastle.com/products/${handle}`;
  if (existingUrls.has(sourceUrl) || existingIds.has(id)) {
    skipped.push({ id, handle, reason: "already listed" });
    continue;
  }
  if (seenFamilies.has(family)) {
    skipped.push({ id, handle, reason: "sibling design family" });
    continue;
  }
  const record = sourceRecords.get(handle);
  const sourceProduct = record?.sourceProduct;
  const image = imageRecords.get(handle)?.image;
  if (!sourceProduct || !image) {
    skipped.push({ id, handle, reason: record?.error || imageRecords.get(handle)?.error || "official source unavailable" });
    continue;
  }
  if (/\b(book|biography|caro-kann)\b/i.test(sourceProduct.title)) {
    skipped.push({ id, handle, reason: "non-physical product" });
    continue;
  }
  if (claimedHashes.has(image.hash)) {
    skipped.push({ id, handle, reason: "official image hash already used" });
    continue;
  }

  const filename = `${id}-primary.${image.extension}`;
  const imagePath = path.join(imageDirectory, filename);
  if (fs.existsSync(imagePath)) throw new Error(`Refusing to overwrite existing media: ${filename}`);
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
  products.push(product);
  existingUrls.add(sourceUrl);
  existingIds.add(id);
  claimedHashes.add(image.hash);
  seenFamilies.add(family);
  added.push({ id, title: product.title, category, image: product.images[0], sourceUrl });
}

if (added.length !== targetCount) {
  throw new Error(`Expected ${targetCount} verified products; accepted ${added.length}`);
}

if (write) fs.writeFileSync(dataPath, `${JSON.stringify(products, null, 2)}\n`);
console.log(JSON.stringify({ mode: write ? "write" : "dry-run", added, skipped, visibleProductCount: products.filter((product) => product.images.some((image) => image.startsWith("/images/products/"))).length }, null, 2));
