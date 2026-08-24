import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDirectory = path.join(root, "public");
const write = process.argv.includes("--write");

// Each image comes from a different official product gallery image and is used
// at exactly one marketing location. These are real product photographs, not
// generated art, remote embeds, or cropped copies of another site image.
const replacements = [
  ["regal-series-premium-staunton-4a-chess-set", 1, "images/about/workshop.jpg"],
  ["1849-early-version-reproduced-4-4-chess-set-in-original-aged-antiqued-boxwood-ebony", 1, "images/blog/collection-ideas.jpg"],
  ["chariot-of-selene-series-4-4-luxury-staunton-chessmen-in-distressed-boxwood-and-ebony-wood", 1, "images/categories/game-room.jpg"],
  ["the-fischer-dubrovnik-1970-upgraded-version-chess-set-in-padouk-natural-boxwood", 1, "images/lifestyle/brand-story.jpg"],
  ["anglo-persian-4-75-luxury-chess-set-by-mandeep-saggu-in-ebony-and-antiqued-boxwood", 1, "images/lifestyle/game-room.jpg"],
  ["leningrad-series-4-luxury-staunton-chess-set-in-lacquered-black-burnt-boxwood", 1, "images/blog/care-guide.jpg"],
  ["william-leuchars-series-1849-historical-reproduction-3-5-chess-set-natural-boxwood-ebony", 1, "images/categories/display.jpg"],
  ["17th-olympiad-havana-1966-circa-reproduction-3-78-staunton-chessmen-ebony-distressed-boxwood", 1, "images/blog/chess-guide.jpg"],
  ["soviet-ussr-1970-reproduced-4-chess-set-in-ebony-and-antiqued-boxwood", 1, "images/categories/chess-sets.jpg"],
];

const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true })
  .flatMap((entry) => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
const imageFile = /\.(avif|webp|png|jpe?g)$/i;
const hash = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");
const normalizeUrl = (url) => url.startsWith("//") ? `https:${url}` : url.replace(/^http:/, "https:");
const withRetry = async (operation) => {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  throw lastError;
};

const existingHashes = new Set(
  walk(publicDirectory)
    .filter((file) => imageFile.test(file) && !replacements.some(([, , target]) => path.join(publicDirectory, target) === file))
    .map((file) => hash(fs.readFileSync(file)))
);

async function sourceProduct(handle) {
  return withRetry(async () => {
    const response = await fetch(`https://www.stauntoncastle.com/products/${handle}.js`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardMediaAudit/1.0)" },
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) throw new Error(`source product returned ${response.status}`);
    return response.json();
  });
}

async function loadReplacement([handle, imageIndex, target]) {
  const product = await sourceProduct(handle);
  const sourceUrl = product.images?.[imageIndex];
  if (!sourceUrl) throw new Error(`${handle} has no gallery image at index ${imageIndex}`);
  const buffer = await withRetry(async () => {
    const response = await fetch(normalizeUrl(sourceUrl), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardMediaAudit/1.0)" },
      signal: AbortSignal.timeout(25_000),
    });
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok || !contentType.startsWith("image/")) throw new Error(`${handle} image unavailable`);
    return Buffer.from(await response.arrayBuffer());
  });
  if (buffer.byteLength < 5_000) throw new Error(`${handle} image is unexpectedly small`);
  return { handle, target, title: product.title, buffer, hash: hash(buffer) };
}

const replacementsWithMedia = [];
for (let index = 0; index < replacements.length; index += 3) {
  replacementsWithMedia.push(...await Promise.all(replacements.slice(index, index + 3).map(loadReplacement)));
}

const assigned = new Set();
for (const replacement of replacementsWithMedia) {
  if (existingHashes.has(replacement.hash)) throw new Error(`${replacement.target} duplicates an existing public image`);
  if (assigned.has(replacement.hash)) throw new Error(`${replacement.target} duplicates another replacement`);
  assigned.add(replacement.hash);
}

if (write) {
  for (const replacement of replacementsWithMedia) {
    const target = path.join(publicDirectory, replacement.target);
    const temporary = `${target}.new`;
    fs.writeFileSync(temporary, replacement.buffer);
    fs.renameSync(temporary, target);
  }
}

console.log(JSON.stringify({
  mode: write ? "write" : "dry-run",
  replacements: replacementsWithMedia.map(({ handle, target, title }) => ({ handle, target, title })),
}, null, 2));
