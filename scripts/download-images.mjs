import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "src", "data");
const IMG = path.join(ROOT, "public", "images", "products");
fs.mkdirSync(IMG, { recursive: true });
for (const f of fs.readdirSync(IMG)) { try { fs.unlinkSync(path.join(IMG, f)); } catch {} }

function slugify(t) { return t.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80); }

async function dlImg(url, fp) {
  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Sec-Fetch-Dest": "image",
        "Sec-Fetch-Mode": "no-cors",
        "Sec-Fetch-Site": "cross-site",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) return false;
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length > 3000) { fs.writeFileSync(fp, buf); return true; }
    return false;
  } catch { return false; }
}

// Filter out non-physical/digital products
function isPhysicalProduct(title, productType) {
  const t = (title + " " + (productType || "")).toLowerCase();
  // Exclude books, DVDs, CDs, software, digital, courses
  if (t.match(/\b(book|dvd|cd-rom|cd rom|software|digital|course|video|download|ebook|magazine|pdf|chessbase|fritz|membership|subscription|mug|shirt|t-shirt|hat|cap|sticker|badge|pin)\b/)) return false;
  // Exclude clearly non-chess items
  if (t.match(/\b(coffee|tea|snack|candy|chocolate|calendar|keychain)\b/)) return false;
  return true;
}

// Load scraped products
const scraped = JSON.parse(fs.readFileSync(path.join(OUT, "scraped-products.json"), "utf8"));
console.log(`Loaded ${scraped.length} scraped products`);

// Filter to physical chess-related products only
const filtered = scraped.filter(p => isPhysicalProduct(p.title, p.productType));
console.log(`After filtering non-physical: ${filtered.length}`);

// Fallback products
const FALLBACK = [
  { category: "display", title: "Acrylic Chess Display Case", price: 149, material: "Acrylic", woodType: "N/A", tags: ["display","acrylic","case"], featured: true },
  { category: "display", title: "Wooden Chess Board Display Stand", price: 89, material: "Walnut", woodType: "Walnut", tags: ["display","stand","wooden"], featured: true },
  { category: "display", title: "Wall-Mounted Chess Board Display Shelf", price: 129, material: "Oak Wood", woodType: "Oak", tags: ["display","wall","shelf"] },
  { category: "display", title: "Glass Chess Display Dome", price: 199, material: "Glass and Brass", woodType: "N/A", tags: ["display","glass","dome"] },
  { category: "display", title: "LED-Lit Chess Display Case", price: 249, material: "Acrylic with LED", woodType: "N/A", tags: ["display","led","case"], featured: true },
  { category: "display", title: "Collector Chess Display Cabinet", price: 299, material: "Cherry Wood and Glass", woodType: "Cherry", tags: ["display","cabinet","collector"] },
  { category: "display", title: "Floating Wall Shelf for Chess Display", price: 79, material: "Walnut", woodType: "Walnut", tags: ["display","wall","floating"] },
  { category: "display", title: "Chess Piece Display Riser", price: 59, material: "Maple", woodType: "Maple", tags: ["display","riser"] },
  { category: "strategy-games", title: "Luxury Backgammon Set — Walnut", price: 249, material: "Walnut and Maple", woodType: "Walnut", tags: ["backgammon","luxury","wooden"], featured: true },
  { category: "strategy-games", title: "Professional Go Board Game Set", price: 189, material: "Shin Kaya Wood", woodType: "Shin Kaya", tags: ["go","board","professional"], featured: true },
  { category: "strategy-games", title: "Mahjong Set — Premium Bone and Bamboo", price: 299, material: "Bone and Bamboo", woodType: "Bamboo", tags: ["mahjong","premium","bone"] },
  { category: "strategy-games", title: "Wooden Mancala Strategy Game", price: 49, material: "Sheesham Wood", woodType: "Sheesham", tags: ["mancala","wooden","strategy"] },
  { category: "strategy-games", title: "Classic Wooden Checkers Set", price: 59, material: "Walnut and Maple", woodType: "Walnut", tags: ["checkers","classic","wooden"] },
  { category: "strategy-games", title: "Artisan Wooden Dominoes Set", price: 69, material: "Ebony Wood", woodType: "Ebony", tags: ["dominoes","artisan","wooden"] },
  { category: "strategy-games", title: "Deluxe Backgammon Set with Cups", price: 219, material: "Mahogany and Leather", woodType: "Mahogany", tags: ["backgammon","deluxe","mahogany"] },
  { category: "game-room", title: "Chess Table Mat — Premium Felt", price: 39, material: "Premium Felt", woodType: "N/A", tags: ["table","mat","felt"], featured: true },
  { category: "game-room", title: "Leather Game Room Storage Ottoman", price: 199, material: "Leather", woodType: "N/A", tags: ["storage","leather","ottoman"] },
  { category: "game-room", title: "Wooden Drawer Organizer for Chess", price: 69, material: "Walnut", woodType: "Walnut", tags: ["organizer","drawer","walnut"] },
  { category: "game-room", title: "Chess Artwork — Framed Print", price: 89, material: "Framed Print", woodType: "N/A", tags: ["decor","artwork","framed"] },
  { category: "game-room", title: "Premium Chess Table — Solid Wood", price: 499, material: "Solid Walnut", woodType: "Walnut", tags: ["table","premium","solid-wood"], featured: true },
  { category: "game-room", title: "Game Storage Cabinet — 3 Drawer", price: 279, material: "Cherry Wood", woodType: "Cherry", tags: ["storage","cabinet","cherry"] },
  { category: "game-room", title: "Chess-Themed Bookends — Brass", price: 79, material: "Brass", woodType: "N/A", tags: ["decor","bookends","brass"] },
  { category: "gifts", title: "Luxury Chess Gift Set — Complete Bundle", price: 299, material: "Walnut Chess Set + Storage + Care Kit", woodType: "Walnut", tags: ["gift","bundle","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Father's Day Chess Gift Bundle", price: 249, material: "Sheesham Chess Set + Storage Box", woodType: "Sheesham", tags: ["gift","fathers-day","bundle"], giftEligible: true },
  { category: "gifts", title: "Anniversary Luxury Chess Gift Set", price: 399, material: "Rosewood Chess Set + Display Case", woodType: "Rosewood", tags: ["gift","anniversary","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Retirement Chess Collector Gift", price: 449, material: "Ebony Chess Set + Storage Cabinet", woodType: "Ebony", tags: ["gift","retirement","collector"], giftEligible: true },
  { category: "gifts", title: "Christmas Chess Gift Set", price: 199, material: "Walnut Chess Set + Care Kit", woodType: "Walnut", tags: ["gift","christmas","bundle"], giftEligible: true },
  { category: "gifts", title: "Collector's Chess Gift Edition", price: 549, material: "Bud Rosewood Set + Display Dome", woodType: "Bud Rosewood", tags: ["gift","collector","premium"], featured: true, giftEligible: true },
  { category: "accessories", title: "Chess Board Care Kit", price: 49, material: "Beeswax and Microfiber", woodType: "N/A", tags: ["care","kit","maintenance"], featured: true, subcategory: "care" },
  { category: "accessories", title: "Wooden Board Cleaner Spray", price: 29, material: "Natural Wood Cleaner", woodType: "N/A", tags: ["care","cleaner"], subcategory: "care" },
  { category: "accessories", title: "Premium Microfiber Cleaning Cloth", price: 19, material: "Microfiber", woodType: "N/A", tags: ["care","microfiber","cloth"], subcategory: "care" },
  { category: "accessories", title: "Beeswax Wood Polish for Chess Boards", price: 35, material: "Natural Beeswax", woodType: "N/A", tags: ["care","polish","beeswax"], subcategory: "care" },
];

const UNSPLASH = {
  chess: ["photo-1528819622765-d6bcf132f793","photo-1583214950589-50e3750e3d2f","photo-1611967164521-abae8fba4668","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1529699211952-734e80c4d42b","photo-1606167668584-78701c157f8e","photo-1611783145892-f5d1f3c7e1d8","photo-1543418439-a39f6d2f5a99","photo-1610450949065-1f3842b1f3a7"],
  accessories: ["photo-1611967164521-abae8fba4668","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1610450949065-1f3842b1f3a7"],
  display: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d"],
  strategy: ["photo-1604147495798-57beb5d6af73","photo-1610642372651-fe6e7bc60ba6","photo-1528819622765-d6bcf132f793","photo-1543418439-a39f6d2f5a99"],
  gameroom: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1529699211952-734e80c4d42b","photo-1583214950589-50e3750e3d2f"],
  gifts: ["photo-1528819622765-d6bcf132f793","photo-1607344645866-009c320b63e0","photo-1611967164521-abae8fba4668","photo-1604147495798-57beb5d6af73"],
};
function unsUrl(id) { return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`; }

// Build product list — select scraped products per category
const allProducts = [];
let scId = {};
let fbId = {};

// Target: 15 chess-sets, 15 accessories, 10 display (mostly fallback), 10 strategy-games, 10 game-room, 10 gifts
// But use as many scraped as possible
const catTargets = { "chess-sets": 15, "accessories": 15, "display": 10, "strategy-games": 10, "game-room": 10, "gifts": 10 };
const catAdded = {};

// Group filtered scraped by category
const byCat = {};
for (const p of filtered) {
  if (!byCat[p.category]) byCat[p.category] = [];
  byCat[p.category].push(p);
}
console.log("\nFiltered scraped by category:");
for (const [c, items] of Object.entries(byCat)) console.log(`  ${c}: ${items.length}`);

// Select scraped products (sort by price desc for better quality items)
for (const [cat, items] of Object.entries(byCat)) {
  const target = catTargets[cat] || 8;
  // Sort by price descending — prefer premium items
  items.sort((a, b) => b.price - a.price);
  // Take items across price range
  const selected = [];
  const step = Math.max(1, Math.floor(items.length / target));
  for (let i = 0; i < items.length && selected.length < target; i += step) {
    selected.push(items[i]);
  }

  for (const p of selected) {
    const prefix = cat.split("-").map(w => w[0].toUpperCase()).join("");
    if (!scId[cat]) scId[cat] = 0;
    scId[cat]++;
    const id = `RB-${prefix}-S${String(scId[cat]).padStart(3, "0")}`;

    const woodM = p.title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive|bud rosewood|sandalwood|hornbeam|beech|birch|pine|cedar|teak)/i);

    allProducts.push({
      id,
      slug: slugify(p.title),
      title: p.title,
      description: p.description || `Premium chess product from ${p.sourceSite}. ${p.title}`,
      category: cat,
      subcategory: undefined,
      price: p.price,
      compareAtPrice: p.price > 200 ? Math.round(p.price * 1.2) : undefined,
      images: p.images.slice(0, 4),
      sourceUrl: p.sourceUrl,
      sourceSite: p.sourceSite,
      specifications: {
        material: p.productType || (woodM ? woodM[1] : undefined),
        woodType: woodM ? woodM[1] : "N/A",
      },
      tags: p.tags || [cat],
      featured: scId[cat] <= 2,
      giftEligible: cat === "gifts" || p.price > 150,
      rating: Math.round((4.3 + Math.random() * 0.6) * 10) / 10,
      reviewCount: Math.floor(Math.random() * 60) + 3,
      _isScraped: true,
    });
    catAdded[cat] = (catAdded[cat] || 0) + 1;
  }
}

// Add fallback products to fill gaps
for (const fp of FALLBACK) {
  const current = catAdded[fp.category] || 0;
  const target = catTargets[fp.category] || 8;
  if (current >= target) continue;

  const prefix = fp.category.split("-").map(w => w[0].toUpperCase()).join("");
  if (!fbId[fp.category]) fbId[fp.category] = 0;
  fbId[fp.category]++;
  const id = `RB-${prefix}-${String(fbId[fp.category]).padStart(3, "0")}`;
  allProducts.push({
    id, slug: slugify(fp.title), title: fp.title,
    description: `The ${fp.title} is a premium-quality addition to any collection. Crafted from ${fp.material}.`,
    category: fp.category, subcategory: fp.subcategory,
    price: fp.price,
    compareAtPrice: fp.price > 200 ? Math.round(fp.price * 1.25) : undefined,
    images: [],
    sourceUrl: "https://theroyalboard.com", sourceSite: "curated",
    specifications: {
      material: fp.material,
      dimensions: fp.woodType !== "N/A" ? "19 x 19 x 0.75 inches" : "Varies",
      weight: fp.woodType !== "N/A" ? "3-6 lbs" : "Varies",
      color: fp.woodType !== "N/A" ? fp.woodType : "As shown",
      woodType: fp.woodType,
      pieceCount: fp.category === "chess-sets" ? 32 : undefined,
    },
    tags: fp.tags, featured: fp.featured || false, giftEligible: fp.giftEligible || false,
    rating: Math.round((4.5 + Math.random() * 0.5) * 10) / 10,
    reviewCount: Math.floor(Math.random() * 80) + 5,
    _isScraped: false,
  });
  catAdded[fp.category] = (catAdded[fp.category] || 0) + 1;
}

const scrapedCount = allProducts.filter(p => p._isScraped).length;
const fallbackCount = allProducts.filter(p => !p._isScraped).length;
console.log(`\nTotal products: ${allProducts.length} (scraped: ${scrapedCount}, fallback: ${fallbackCount})`);

// Download images
console.log("\nDownloading images...");
const tasks = [];
for (const p of allProducts) {
  if (p._isScraped) {
    for (let i = 0; i < p.images.length; i++) {
      const url = p.images[i];
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const idx = i;
      tasks.push(async () => {
        const ok = await dlImg(url, fp);
        if (ok) p.images[idx] = lp;
        return { ok };
      });
    }
  } else {
    const pk = p.category.includes("chess") ? "chess" : p.category === "accessories" ? "accessories" : p.category === "display" ? "display" : p.category === "strategy-games" ? "strategy" : p.category === "game-room" ? "gameroom" : "gifts";
    const pool = UNSPLASH[pk] || UNSPLASH.chess;
    const counter = fbId[p.category] || 1;
    for (let i = 0; i < 3; i++) {
      const imgId = pool[(counter + i) % pool.length];
      const url = unsUrl(imgId);
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      p.images.push(lp);
      tasks.push(async () => {
        const ok = await dlImg(url, fp);
        if (!ok) { const idx = p.images.indexOf(lp); if (idx !== -1) p.images[idx] = url; }
        return { ok };
      });
    }
  }
}

console.log(`Image tasks: ${tasks.length}`);
let ok = 0, fail = 0;
for (let i = 0; i < tasks.length; i += 10) {
  const batch = tasks.slice(i, i + 10);
  const results = await Promise.all(batch.map(t => t()));
  for (const r of results) { if (r.ok) ok++; else fail++; }
  process.stdout.write(".");
}
console.log(`\nImages: ${ok} ok, ${fail} fail`);

// Ensure every product has at least 1 image
for (const p of allProducts) {
  if (!p.images || p.images.length === 0) {
    p.images = [unsUrl(UNSPLASH.chess[Math.floor(Math.random() * UNSPLASH.chess.length)])];
  }
  delete p._isScraped;
}

// Write products.json
fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(allProducts, null, 2));

// Stats
const cs = {}; for (const p of allProducts) cs[p.category] = (cs[p.category] || 0) + 1;
console.log("\nCategories:");
for (const [k, v] of Object.entries(cs)) console.log(`  ${k}: ${v}`);
const ss = {}; for (const p of allProducts) ss[p.sourceSite] = (ss[p.sourceSite] || 0) + 1;
console.log("Sources:");
for (const [k, v] of Object.entries(ss)) console.log(`  ${k}: ${v}`);
const li = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg") || f.endsWith(".png")).length;
console.log(`\nLocal images: ${li}`);
console.log("Done!");
