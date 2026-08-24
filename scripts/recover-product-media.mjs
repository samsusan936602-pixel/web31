import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src", "data", "products.json");
const imageDirectory = path.join(root, "public", "images", "products");
const products = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const PAGE_TIMEOUT_MS = Number(process.env.PAGE_TIMEOUT_MS || 15_000);
const IMAGE_TIMEOUT_MS = Number(process.env.IMAGE_TIMEOUT_MS || 45_000);
const BATCH_SIZE = Number(process.env.MEDIA_BATCH_SIZE || 3);
const requestedSites = process.env.MEDIA_SITES?.split(",").map((site) => site.trim()).filter(Boolean);
// URLs exposed by the corresponding official product-page image links when the
// storefront itself responds with bot protection. These are still first-party
// House of Staunton CDN assets, not search thumbnails or third-party media.
const manualOfficialImages = {
  "RB-CS-S014": "https://www.houseofstaunton.com/cdn/shop/files/mwJhNo2ypG17HNxYP0_2j77m2mOi8CXqmVM-zL8jV5A.png?v=1774902367&width=360",
  "RB-CS-S015": "https://www.houseofstaunton.com/cdn/shop/files/ZX37tOHtO4bru0HgKrq7aFlHsphXNumf1q3EjXKnAJY.png?v=1772479568&width=360",
};

const imageExtension = (contentType) => {
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("webp")) return "webp";
  return "jpg";
};

const verifiedLocalImageExists = (product, image) =>
  image.startsWith(`/images/products/${product.id}-primary.`) &&
  fs.existsSync(path.join(root, "public", image));

const ogImageFromHtml = (html) => {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image/i,
  ];
  return patterns.map((pattern) => html.match(pattern)?.[1]).find(Boolean) ?? null;
};

const normalizeImageUrl = (url) => {
  if (url.startsWith("//")) return `https:${url}`;
  return url.replace(/^http:/, "https:");
};

async function shopifyProductImages(product) {
  try {
    const source = new URL(product.sourceUrl);
    const handle = source.pathname.split("/").filter(Boolean).at(-1);
    if (!handle) return [];
    const response = await fetch(`${source.origin}/products/${handle}.js`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardMediaAudit/1.0)" },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    if (!response.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload.images) ? payload.images : [];
  } catch {
    return [];
  }
}

const claimedHashes = new Set();

async function fetchProductImage(product) {
  try {
    const candidateUrls = manualOfficialImages[product.id] ? [manualOfficialImages[product.id]] : [];
    candidateUrls.push(...await shopifyProductImages(product));

    if (candidateUrls.length === 0) {
      const pageResponse = await fetch(product.sourceUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardMediaAudit/1.0)" },
        signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      });
      if (!pageResponse.ok) return null;
      const imageUrl = ogImageFromHtml(await pageResponse.text());
      if (imageUrl) candidateUrls.push(imageUrl);
    }

    for (const candidateUrl of [...new Set(candidateUrls)]) {
      if (!candidateUrl?.startsWith("http") && !candidateUrl?.startsWith("//")) continue;
      const imageResponse = await fetch(normalizeImageUrl(candidateUrl), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; TheRoyalBoardMediaAudit/1.0)" },
        signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      });
      const contentType = imageResponse.headers.get("content-type") || "";
      if (!imageResponse.ok || !contentType.startsWith("image/")) continue;

      const buffer = Buffer.from(await imageResponse.arrayBuffer());
      if (buffer.byteLength < 5_000) continue;
      const hash = crypto.createHash("sha256").update(buffer).digest("hex");
      if (claimedHashes.has(hash)) continue;

      const filename = `${product.id}-primary.${imageExtension(contentType)}`;
      fs.writeFileSync(path.join(imageDirectory, filename), buffer);
      claimedHashes.add(hash);
      return `/images/products/${filename}`;
    }
    return null;
  } catch {
    return null;
  }
}

const seenIds = new Map();
for (const product of products) {
  const occurrence = (seenIds.get(product.id) || 0) + 1;
  seenIds.set(product.id, occurrence);
  if (occurrence > 1) {
    product.id = `${product.id}-${occurrence}`;
    product.images = [];
  } else {
    // Only retain media this script fetched from the product's own source page.
    product.images = product.images.filter((image) => verifiedLocalImageExists(product, image));
  }
}

for (const product of products) {
  const image = product.images[0];
  if (!image) continue;
  const buffer = fs.readFileSync(path.join(root, "public", image));
  claimedHashes.add(crypto.createHash("sha256").update(buffer).digest("hex"));
}

const pending = products.filter(
  (product) =>
    product.images.length === 0 &&
    product.sourceSite !== "curated" &&
    product.sourceUrl.startsWith("http") &&
    (!requestedSites || requestedSites.includes(product.sourceSite))
);
const recovered = [];
for (let index = 0; index < pending.length; index += BATCH_SIZE) {
  const batch = pending.slice(index, index + BATCH_SIZE);
  recovered.push(...await Promise.all(batch.map(async (product) => ({ product, image: await fetchProductImage(product) }))));
}

for (const { product, image } of recovered) {
  if (image) product.images = [image];
}

// A few source pages intentionally advertise the same image for sibling SKUs.
// This storefront never shows that image against more than one product.
const finalClaimedHashes = new Map();
for (const product of products) {
  const image = product.images[0];
  if (!image) continue;
  const imagePath = path.join(root, "public", image);
  const hash = fs.existsSync(imagePath)
    ? crypto.createHash("sha256").update(fs.readFileSync(imagePath)).digest("hex")
    : null;
  if (!hash) {
    product.images = [];
  } else if (finalClaimedHashes.has(hash)) {
    product.images = [];
  } else {
    finalClaimedHashes.set(hash, product.id);
  }
}

fs.writeFileSync(dataPath, `${JSON.stringify(products, null, 2)}\n`);

console.log(JSON.stringify({
  recovered: recovered.filter(({ image }) => image).length,
  unavailable: products.filter((product) => product.images.length === 0).map(({ id, title }) => ({ id, title })),
}, null, 2));
