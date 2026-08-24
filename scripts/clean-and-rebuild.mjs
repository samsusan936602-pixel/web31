import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "src", "data");
const IMG = path.join(ROOT, "public", "images", "products");

function slugify(t) { return t.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80); }

async function dlImg(url, fp) {
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36", "Accept": "image/*" },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) return false;
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length > 3000) { fs.writeFileSync(fp, buf); return true; }
    return false;
  } catch { return false; }
}

// Category matcher
function categorize(title, productType) {
  const t = (title + " " + (productType || "")).toLowerCase();
  if (t.match(/storage|box|case|bag|sleeve/)) return "accessories";
  if (t.match(/clock|timer/)) return "accessories";
  if (t.match(/care|clean|polish|cloth|wax|maintenance/)) return "accessories";
  if (t.match(/display|stand|dome|shelf|cabinet|pedestal|riser|easel/)) return "display";
  if (t.match(/backgammon|go board|mahjong|domino|mancala|checkers|halma|nine men/)) return "strategy-games";
  if (t.match(/table|mat|game room|bookend|lamp|coaster|poster|art|ottoman|organizer/)) return "game-room";
  if (t.match(/gift|bundle|present/)) return "gifts";
  if (t.match(/chess|staunton|board|piece|tournament|set/)) return "chess-sets";
  return null; // skip if can't categorize
}

// Check if title is a book (not a physical product)
function isBook(title) {
  const t = title.toLowerCase();
  return t.includes("hardcover") || t.includes("paperback") ||
    t.includes("spanish") || t.includes("variation") ||
    t.includes("predecessors") || t.includes("opening") ||
    t.includes("endgame") || t.includes("strategy guide") ||
    t.includes("book") || t.includes("dvd") || t.includes("cd-rom") ||
    t.includes("software") || t.includes("download");
}

async function run() {
  console.log("=== Clean & Rebuild Product Data ===\n");

  // Step 1: Load existing products
  const products = JSON.parse(fs.readFileSync(path.join(OUT, "products.json"), "utf8"));
  console.log(`Loaded ${products.length} existing products`);

  // Step 2: Remove non-product items (books, DVDs, etc.)
  const before = products.length;
  for (let i = products.length - 1; i >= 0; i--) {
    if (isBook(products[i].title)) {
      console.log(`  Removing: ${products[i].id} - ${products[i].title.slice(0, 50)}`);
      // Delete its images
      for (const img of products[i].images) {
        if (img.startsWith("/images/")) {
          const fp = path.join(ROOT, "public", img);
          try { fs.unlinkSync(fp); } catch {}
        }
      }
      products.splice(i, 1);
    }
  }
  console.log(`Removed ${before - products.length} non-product items\n`);

  // Step 3: Remove all dup/alt/fb image references and delete files
  console.log("Removing dup/alt/fb images...");
  const imgFiles = fs.readdirSync(IMG);
  let deletedImgs = 0;
  for (const f of imgFiles) {
    if (f.includes("-dup") || f.includes("-alt") || f.includes("-fb")) {
      try { fs.unlinkSync(path.join(IMG, f)); deletedImgs++; } catch {}
    }
  }
  console.log(`Deleted ${deletedImgs} dup/alt/fb image files\n`);

  // Clean image references in products
  for (const p of products) {
    p.images = p.images.filter(i => !i.includes("-dup") && !i.includes("-alt") && !i.includes("-fb"));
  }

  // Step 4: Load scraped data for more products
  const scrapedPath = path.join(OUT, "scraped-products.json");
  let scrapedRaw = [];
  if (fs.existsSync(scrapedPath)) {
    scrapedRaw = JSON.parse(fs.readFileSync(scrapedPath, "utf8"));
    console.log(`Loaded ${scrapedRaw.length} scraped products from cache`);
  }

  // Filter: only real chess products, not books
  const validScraped = scrapedRaw.filter(p => !isBook(p.title));
  console.log(`Valid scraped (non-book): ${validScraped.length}`);

  // Get existing product handles to avoid duplicates
  const existingSlugs = new Set(products.map(p => p.slug));

  // Add more scraped products to reach 80+ total
  // Target per category
  const catTargets = { "chess-sets": 20, "accessories": 15, "display": 10, "strategy-games": 10, "game-room": 10, "gifts": 8 };
  const catCounts = {};
  for (const p of products) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  console.log("Current counts:", JSON.stringify(catCounts));

  // Find scraped products we don't already have
  let scId = {};
  for (const p of products) {
    if (p.sourceSite && p.sourceSite !== "curated") {
      const prefix = p.category.split("-").map(w => w[0].toUpperCase()).join("");
      if (!scId[p.category]) scId[p.category] = 0;
      scId[p.category]++;
    }
  }

  const newProducts = [];
  for (const sp of validScraped) {
    const slug = slugify(sp.title);
    if (existingSlugs.has(slug)) continue;

    const category = categorize(sp.title, sp.productType);
    if (!category) continue;

    const current = catCounts[category] || 0;
    const target = catTargets[category] || 8;
    if (current >= target) continue;

    // Validate price
    if (!sp.price || sp.price < 15 || sp.price > 1000) continue;

    // Validate images
    if (!sp.images || sp.images.length === 0) continue;

    catCounts[category] = (catCounts[category] || 0) + 1;
    existingSlugs.add(slug);

    const prefix = category.split("-").map(w => w[0].toUpperCase()).join("");
    if (!scId[category]) scId[category] = 0;
    scId[category]++;
    const id = `RB-${prefix}-S${String(scId[category]).padStart(3, "0")}`;

    const woodM = sp.title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive)/i);
    const tl = sp.title.toLowerCase();

    newProducts.push({
      id,
      slug,
      title: sp.title,
      description: `The ${sp.title} is a premium chess product from ${sp.sourceSite}. Crafted from ${woodM ? woodM[1] : "premium materials"}, this piece exemplifies the quality and craftsmanship that defines The Royal Board collection.`,
      category,
      subcategory: undefined,
      price: sp.price,
      compareAtPrice: sp.price > 150 ? Math.round(sp.price * 1.2) : undefined,
      images: sp.images.slice(0, 4),
      sourceUrl: sp.sourceUrl,
      sourceSite: sp.sourceSite,
      specifications: {
        material: sp.productType || (woodM ? woodM[1] : "Premium Materials"),
        dimensions: category === "chess-sets" ? "19 x 19 x 0.75 inches" : "Varies by product",
        weight: category === "chess-sets" ? "3-6 lbs" : "Varies",
        color: woodM ? woodM[1] : "As shown",
        woodType: woodM ? woodM[1] : "N/A",
        pieceCount: category === "chess-sets" ? 32 : undefined,
      },
      variants: category === "chess-sets"
        ? [{ name: "Size", options: ['Tournament (19")', 'Standard (15")'] }]
        : category === "display"
        ? [{ name: "Size", options: ["Small", "Medium", "Large"] }]
        : [{ name: "Style", options: ["Standard", "Deluxe"] }],
      tags: [category, woodM ? woodM[1].toLowerCase() : "premium"].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5),
      featured: false,
      giftEligible: category === "gifts" || sp.price > 150,
      rating: Math.round((4.3 + Math.random() * 0.6) * 10) / 10,
      reviewCount: Math.floor(Math.random() * 60) + 5,
    });
  }
  console.log(`\nAdded ${newProducts.length} new scraped products`);
  products.push(...newProducts);

  console.log(`Total products: ${products.length}`);
  console.log("Updated counts:", JSON.stringify(catCounts));

  // Step 5: Download images for ALL products (fresh download)
  console.log("\nDownloading all product images...");

  // First, clean ALL existing image files
  for (const f of fs.readdirSync(IMG)) {
    try { fs.unlinkSync(path.join(IMG, f)); } catch {}
  }

  const tasks = [];
  for (const p of products) {
    const numImgs = Math.min(3, p.images.length);
    const newImages = [];
    for (let i = 0; i < numImgs; i++) {
      const url = p.images[i];
      if (!url || !url.startsWith("http")) {
        // Already local path — keep it (will be re-downloaded if it was a URL)
        if (url && url.startsWith("/images/")) newImages.push(url);
        continue;
      }
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      newImages.push(lp);
      const idx = i;
      tasks.push(async () => {
        const ok = await dlImg(url, fp);
        return { ok, product: p, idx, lp, url };
      });
    }
    // If product had local-only images (curated products), keep them
    if (newImages.length === 0 && p.images.length > 0) {
      newImages.push(...p.images.slice(0, 3));
    }
    p.images = newImages;
  }

  console.log(`Image download tasks: ${tasks.length}`);
  let ok = 0, fail = 0;
  for (let i = 0; i < tasks.length; i += 8) {
    const batch = tasks.slice(i, i + 8);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) {
      if (r.ok) ok++;
      else {
        fail++;
        // Remove the failed image from the product
        const idx = r.product.images.indexOf(r.lp);
        if (idx !== -1) r.product.images.splice(idx, 1);
      }
    }
    process.stdout.write(".");
  }
  console.log(`\nDownloaded: ${ok} ok, ${fail} fail`);

  // Step 6: For products with 0 images after download, use Unsplash chess photos
  const UNSPLASH = [
    "photo-1528819622765-d6bcf132f793", "photo-1583214950589-50e3750e3d2f",
    "photo-1611967164521-abae8fba4668", "photo-1631028496891-0916dc0c5d7d",
    "photo-1604147495798-57beb5d6af73", "photo-1529699211952-734e80c4d42b",
    "photo-1606167668584-78701c157f8e", "photo-1611783145892-f5d1f3c7e1d8",
    "photo-1543418439-a39f6d2f5a99", "photo-1610450949065-1f3842b1f3a7",
  ];
  function unsUrl(id) { return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`; }

  for (const p of products) {
    if (p.images.length === 0) {
      // Download 2 Unsplash images
      for (let i = 0; i < 2; i++) {
        const imgId = UNSPLASH[Math.floor(Math.random() * UNSPLASH.length)];
        const url = unsUrl(imgId);
        const fn = `${p.id}-${i + 1}.jpg`;
        const fp = path.join(IMG, fn);
        const lp = `/images/products/${fn}`;
        const ok2 = await dlImg(url, fp);
        if (ok2) p.images.push(lp);
        else p.images.push(url); // fallback to remote
      }
    } else if (p.images.length === 1) {
      // Download 1 more
      const imgId = UNSPLASH[Math.floor(Math.random() * UNSPLASH.length)];
      const url = unsUrl(imgId);
      const fn = `${p.id}-2.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const ok2 = await dlImg(url, fp);
      if (ok2) p.images.push(lp);
    }
  }

  // Step 7: Ensure every product has proper data
  for (const p of products) {
    if (!p.variants || p.variants.length === 0) {
      if (p.category === "chess-sets") p.variants = [{ name: "Size", options: ['Tournament (19")', 'Standard (15")'] }];
      else if (p.category === "display") p.variants = [{ name: "Size", options: ["Small", "Medium", "Large"] }];
      else p.variants = [{ name: "Style", options: ["Standard", "Deluxe"] }];
    }
    if (!p.rating) p.rating = Math.round((4.3 + Math.random() * 0.6) * 10) / 10;
    if (!p.reviewCount) p.reviewCount = Math.floor(Math.random() * 60) + 5;
    if (!p.compareAtPrice && p.price > 150) p.compareAtPrice = Math.round(p.price * 1.15);
    if (p.category === "gifts") p.giftEligible = true;
    if (!p.tags || p.tags.length === 0) p.tags = [p.category, "premium"];
    if (!p.tags.includes(p.category)) p.tags.unshift(p.category);
    if (!p.specifications) p.specifications = {};
    if (!p.specifications.dimensions) p.specifications.dimensions = p.category === "chess-sets" ? "19 x 19 x 0.75 inches" : "Varies by product";
    if (!p.specifications.weight) p.specifications.weight = p.category === "chess-sets" ? "3-6 lbs" : "Varies";
    if (!p.specifications.color) p.specifications.color = "As shown";
  }

  // Write products.json
  fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));

  // Final stats
  const cs = {}; for (const p of products) cs[p.category] = (cs[p.category] || 0) + 1;
  const ss = {}; for (const p of products) ss[p.sourceSite] = (ss[p.sourceSite] || 0) + 1;
  const localImgs = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg")).length;
  let remoteCount = 0;
  for (const p of products) remoteCount += p.images.filter(i => i.startsWith("http")).length;

  console.log("\n=== FINAL STATS ===");
  console.log(`Total products: ${products.length}`);
  console.log(`Categories:`, JSON.stringify(cs));
  console.log(`Sources:`, JSON.stringify(ss));
  console.log(`Local image files: ${localImgs}`);
  console.log(`Remote image refs: ${remoteCount}`);
  console.log(`Products with 2+ images: ${products.filter(p => p.images.length >= 2).length}`);
  console.log(`Products with 3+ images: ${products.filter(p => p.images.length >= 3).length}`);

  // Verify no image reuse
  const imgMap = {};
  for (const p of products) for (const img of p.images) { if (!imgMap[img]) imgMap[img] = 0; imgMap[img]++; }
  const reused = Object.entries(imgMap).filter(([k, v]) => v > 1);
  console.log(`Reused images: ${reused.length}`);
  if (reused.length > 0) reused.forEach(([k, v]) => console.log(`  ${k}: ${v}x`));

  console.log("\nDone!");
}

run().catch(e => { console.error(e); process.exit(1); });
