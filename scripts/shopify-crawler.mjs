import https from "https";
import fs from "fs";
import path from "path";

const OUT_DIR = path.join(process.cwd(), "src", "data");
const IMG_DIR = path.join(process.cwd(), "public", "images", "products");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });
for (const f of fs.readdirSync(IMG_DIR)) { try { fs.unlinkSync(path.join(IMG_DIR, f)); } catch {} }

const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
];
function ua() { return UAS[Math.floor(Math.random() * UAS.length)]; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function slugify(t) { return t.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80); }

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: { "User-Agent": ua(), "Accept": "application/json", "Accept-Language": "en-US,en;q=0.9" },
      timeout: 20000,
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchJson(res.headers.location));
      }
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString())); }
        catch { resolve(null); }
      });
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
  });
}

function downloadImage(url, filepath) {
  return new Promise((resolve) => {
    try {
      const u = new URL(url);
      const req = https.get(url, {
        headers: { "User-Agent": ua(), "Accept": "image/*", "Referer": u.origin },
        timeout: 15000,
      }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(downloadImage(res.headers.location, filepath));
        }
        if (res.statusCode !== 200) { resolve(false); return; }
        const chunks = [];
        res.on("data", c => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          if (buf.length > 3000) { fs.writeFileSync(filepath, buf); resolve(true); }
          else resolve(false);
        });
      });
      req.on("error", () => resolve(false));
      req.on("timeout", () => { req.destroy(); resolve(false); });
    } catch { resolve(false); }
  });
}

// Shopify stores with products.json endpoint
const SHOPIFY_SOURCES = [
  { host: "www.chesshouse.com", categoryMap: {
    "chess set": "chess-sets", "chess pieces": "chess-sets", "chess board": "chess-sets",
    "staunton": "chess-sets", "tournament": "chess-sets", "travel chess": "chess-sets",
    "storage": "accessories", "box": "accessories", "case": "accessories",
    "clock": "accessories", "timer": "accessories",
    "display": "display", "stand": "display",
    "backgammon": "strategy-games", "go board": "strategy-games", "mahjong": "strategy-games",
    "game room": "game-room", "table": "game-room", "mat": "game-room",
    "gift": "gifts",
  }},
  { host: "chessset.com", categoryMap: {
    "chess set": "chess-sets", "chess pieces": "chess-sets", "chess board": "chess-sets",
    "staunton": "chess-sets", "tournament": "chess-sets", "travel": "chess-sets",
    "storage": "accessories", "box": "accessories", "case": "accessories",
    "clock": "accessories", "timer": "accessories", "scorebook": "accessories",
    "display": "display", "stand": "display", "dome": "display",
    "backgammon": "strategy-games", "go": "strategy-games", "mahjong": "strategy-games", "domino": "strategy-games",
    "table": "game-room", "mat": "game-room", "art": "game-room", "poster": "game-room",
    "gift": "gifts",
  }},
  { host: "www.wholesalechess.com", categoryMap: {
    "chess set": "chess-sets", "chess pieces": "chess-sets", "chess board": "chess-sets",
    "storage": "accessories", "clock": "accessories", "timer": "accessories",
    "display": "display", "backgammon": "strategy-games", "gift": "gifts",
  }},
  { host: "www.chess4less.com", categoryMap: {
    "chess set": "chess-sets", "chess pieces": "chess-sets", "chess board": "chess-sets",
    "staunton": "chess-sets", "storage": "accessories", "clock": "accessories",
    "display": "display", "backgammon": "strategy-games", "gift": "gifts",
  }},
];

function categorize(title, categoryMap, defaultCat) {
  const lower = title.toLowerCase();
  for (const [keyword, cat] of Object.entries(categoryMap)) {
    if (lower.includes(keyword)) return cat;
  }
  return defaultCat || "chess-sets";
}

async function crawlShopifyStore(host, categoryMap) {
  const products = [];
  const collections = [
    "chess-sets", "chess-pieces", "chess-boards", "luxury-chess-sets",
    "wooden-chess-sets", "chess-storage", "chess-clocks", "chess-display",
    "backgammon", "strategy-games", "game-room", "gifts",
    "all", "frontpage",
  ];

  const triedUrls = new Set();

  // Try collection-specific JSON endpoints
  for (const col of collections) {
    const url = `https://${host}/collections/${col}/products.json?limit=50`;
    if (triedUrls.has(url)) continue;
    triedUrls.add(url);

    try {
      await sleep(500);
      console.log(`  [${host}] /collections/${col}/products.json`);
      const data = await fetchJson(url);
      if (!data || !data.products || data.products.length === 0) continue;

      console.log(`  [${host}] ${col}: ${data.products.length} products`);

      for (const p of data.products) {
        if (!p.title || p.title.length < 5) continue;

        // Determine category
        const productType = (p.product_type || "").toLowerCase();
        const titleLower = p.title.toLowerCase();
        let category = categorize(p.title + " " + productType, categoryMap, null);
        if (!category) {
          // Try product type
          category = categorize(productType, categoryMap, null);
        }
        if (!category) continue; // skip if we can't categorize

        // Price
        let price = null;
        const variants = p.variants || [];
        for (const v of variants) {
          if (v.price) {
            const pr = parseFloat(v.price);
            if (pr > 10 && (!price || pr < price)) price = pr;
          }
        }
        if (!price || price < 10 || price > 5000) continue;

        // Images
        const images = (p.images || []).map(img => {
          let src = img.src || img;
          if (typeof src !== "string") return null;
          // Get larger version
          src = src.replace(/_\d+x\d+\./, "_800x800.");
          src = src.replace(/\.(jpg|jpeg|png|webp).*$/, ".$1");
          return src;
        }).filter(Boolean).slice(0, 5);

        if (images.length === 0) continue;

        // Description
        let desc = (p.body_html || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 300);

        // Tags
        const tags = (p.tags || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean).slice(0, 5);

        // Material from title
        const woodMatch = p.title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive)/i);

        products.push({
          title: p.title,
          price,
          description: desc || `Premium chess product from ${host}. ${p.title}`,
          category,
          images,
          sourceUrl: `https://${host}/products/${p.handle}`,
          sourceSite: host.replace("www.", ""),
          specifications: {
            material: woodMatch ? woodMatch[1] : (productType || undefined),
            woodType: woodMatch ? woodMatch[1] : "N/A",
          },
          tags: tags.length > 0 ? tags : [category],
          _handle: p.handle,
        });
      }
    } catch (e) {
      // silent
    }
  }

  // Also try /products.json (all products)
  const allUrl = `https://${host}/products.json?limit=250`;
  if (!triedUrls.has(allUrl)) {
    triedUrls.add(allUrl);
    try {
      console.log(`  [${host}] /products.json?limit=250`);
      const data = await fetchJson(allUrl);
      if (data && data.products) {
        console.log(`  [${host}] all: ${data.products.length} products`);
        for (const p of data.products) {
          if (!p.title || p.title.length < 5) continue;
          if (products.find(x => x._handle === p.handle)) continue;

          const category = categorize(p.title + " " + (p.product_type || ""), categoryMap, null);
          if (!category) continue;

          let price = null;
          for (const v of (p.variants || [])) {
            if (v.price) { const pr = parseFloat(v.price); if (pr > 10 && (!price || pr < price)) price = pr; }
          }
          if (!price || price < 10 || price > 5000) continue;

          const images = (p.images || []).map(img => {
            let s = img.src || img;
            if (typeof s !== "string") return null;
            s = s.replace(/_\d+x\d+\./, "_800x800.").replace(/\.(jpg|jpeg|png|webp).*$/, ".$1");
            return s;
          }).filter(Boolean).slice(0, 5);
          if (images.length === 0) continue;

          let desc = (p.body_html || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
          const tags = (p.tags || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean).slice(0, 5);
          const woodMatch = p.title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive)/i);

          products.push({
            title: p.title, price,
            description: desc || `Premium product from ${host}. ${p.title}`,
            category, images,
            sourceUrl: `https://${host}/products/${p.handle}`,
            sourceSite: host.replace("www.", ""),
            specifications: { material: woodMatch ? woodMatch[1] : (p.product_type || undefined), woodType: woodMatch ? woodMatch[1] : "N/A" },
            tags: tags.length > 0 ? tags : [category],
            _handle: p.handle,
          });
        }
      }
    } catch {}
  }

  return products;
}

// Fallback data
const FALLBACK = [
  { category: "chess-sets", title: "Walnut Tournament Chess Set", price: 199, woodType: "Walnut", material: "Walnut and Maple", tags: ["walnut","tournament","wooden"], featured: true },
  { category: "chess-sets", title: "Maple Luxury Chess Set", price: 249, woodType: "Maple", material: "Hard Maple", tags: ["maple","luxury","wooden"], featured: true },
  { category: "chess-sets", title: "Handcrafted Rosewood Chess Set", price: 329, woodType: "Rosewood", material: "Rosewood and Boxwood", tags: ["rosewood","handcrafted"], featured: true },
  { category: "chess-sets", title: "Sheesham Wooden Chess Board Set", price: 149, woodType: "Sheesham", material: "Sheesham and Boxwood", tags: ["sheesham","wooden"] },
  { category: "chess-sets", title: "Ebony Staunton Chess Set", price: 499, woodType: "Ebony", material: "Ebony and Boxwood", tags: ["ebony","staunton","luxury"], featured: true },
  { category: "chess-sets", title: "Marble Chess Set — Nero Marquina", price: 389, woodType: "N/A", material: "Marble", tags: ["marble","luxury","stone"] },
  { category: "chess-sets", title: "Bud Rosewood Collector Chess Set", price: 449, woodType: "Bud Rosewood", material: "Bud Rosewood and Boxwood", tags: ["bud-rosewood","collector"] },
  { category: "chess-sets", title: "Folding Magnetic Travel Chess Set", price: 59, woodType: "Sheesham", material: "Wood with Magnetic Pieces", tags: ["travel","magnetic","folding"] },
  { category: "chess-sets", title: "Classic Staunton Walnut Chess Set", price: 179, woodType: "Walnut", material: "Walnut and Maple", tags: ["staunton","classic","wooden"] },
  { category: "chess-sets", title: "Hand-Tuned Boxwood Chess Pieces Set", price: 219, woodType: "Boxwood", material: "Boxwood and Rosewood", tags: ["boxwood","hand-tuned"] },
  { category: "chess-sets", title: "Tournament Size Maple Chess Set", price: 189, woodType: "Maple", material: "Maple and Walnut", tags: ["tournament","maple"] },
  { category: "chess-sets", title: "Crimson Rosewood Luxury Chess Set", price: 379, woodType: "Crimson Rosewood", material: "Crimson Rosewood and Boxwood", tags: ["rosewood","luxury"] },
  { category: "chess-sets", title: "Genuine Ebonywood Chess Set", price: 549, woodType: "Ebony", material: "Genuine Ebony and Boxwood", tags: ["ebony","premium"], featured: true },
  { category: "chess-sets", title: "Walnut Veneer Chess Set with Storage", price: 229, woodType: "Walnut", material: "Walnut Veneer", tags: ["walnut","storage","wooden"] },
  { category: "chess-sets", title: "Italian Olive Wood Chess Set", price: 349, woodType: "Olive Wood", material: "Italian Olive Wood", tags: ["olive-wood","italian","luxury"] },
  { category: "chess-sets", title: "Brass and Wood Chess Set", price: 299, woodType: "Sheesham", material: "Sheesham Wood with Brass Inlay", tags: ["brass","decorative"] },
  { category: "chess-sets", title: "Portable Folding Chess Set — Medium", price: 79, woodType: "Beech", material: "Beech Wood", tags: ["travel","folding","portable"] },
  { category: "chess-sets", title: "Red Sandalwood Premium Chess Set", price: 899, woodType: "Red Sandalwood", material: "Red Sandalwood and Boxwood", tags: ["sandalwood","premium","collector"], featured: true },
  { category: "chess-sets", title: "Mahogany Chess Set with Molded Edge", price: 199, woodType: "Mahogany", material: "Mahogany and Maple", tags: ["mahogany","classic"] },
  { category: "chess-sets", title: "Stone Resin Marble Chess Set", price: 169, woodType: "N/A", material: "Stone Resin", tags: ["marble","stone","decorative"] },
  { category: "accessories", title: "Walnut Chess Piece Storage Box", price: 89, woodType: "Walnut", material: "Solid Walnut", tags: ["storage","walnut","box"], featured: true, subcategory: "storage" },
  { category: "accessories", title: "Leather Chess Piece Case", price: 129, woodType: "N/A", material: "Genuine Leather", tags: ["storage","leather","case"], subcategory: "storage" },
  { category: "accessories", title: "Velvet Chess Piece Storage Bag", price: 39, woodType: "N/A", material: "Velvet", tags: ["storage","velvet","bag"], subcategory: "storage" },
  { category: "accessories", title: "Maple Chess Storage Cabinet", price: 149, woodType: "Maple", material: "Solid Maple", tags: ["storage","maple","cabinet"], subcategory: "storage" },
  { category: "accessories", title: "Deluxe Wooden Chess Box with Tray", price: 119, woodType: "Sheesham", material: "Sheesham Wood", tags: ["storage","box","tray"], subcategory: "storage" },
  { category: "accessories", title: "Chess Board Care Kit", price: 49, woodType: "N/A", material: "Beeswax and Microfiber", tags: ["care","kit","maintenance"], featured: true, subcategory: "care" },
  { category: "accessories", title: "Wooden Board Cleaner Spray", price: 29, woodType: "N/A", material: "Natural Wood Cleaner", tags: ["care","cleaner"], subcategory: "care" },
  { category: "accessories", title: "Premium Microfiber Cleaning Cloth", price: 19, woodType: "N/A", material: "Microfiber", tags: ["care","microfiber","cloth"], subcategory: "care" },
  { category: "accessories", title: "Beeswax Wood Polish for Chess Boards", price: 35, woodType: "N/A", material: "Natural Beeswax", tags: ["care","polish","beeswax"], subcategory: "care" },
  { category: "accessories", title: "Digital Chess Clock — Tournament Edition", price: 129, woodType: "N/A", material: "Plastic and Electronics", tags: ["clock","digital","tournament"], featured: true, subcategory: "clocks" },
  { category: "accessories", title: "Analog Chess Clock — Classic Wood", price: 89, woodType: "Walnut", material: "Walnut and Brass", tags: ["clock","analog","wooden"], subcategory: "clocks" },
  { category: "accessories", title: "Professional Tournament Chess Timer", price: 159, woodType: "N/A", material: "ABS Plastic", tags: ["clock","tournament","professional"], subcategory: "clocks" },
  { category: "accessories", title: "Wooden Frame Digital Chess Clock", price: 99, woodType: "Sheesham", material: "Sheesham Frame with Digital Display", tags: ["clock","digital","wooden"], subcategory: "clocks" },
  { category: "accessories", title: "Compact Travel Chess Clock", price: 59, woodType: "N/A", material: "Plastic", tags: ["clock","travel","compact"], subcategory: "clocks" },
  { category: "display", title: "Acrylic Chess Display Case", price: 149, woodType: "N/A", material: "Acrylic", tags: ["display","acrylic","case"], featured: true },
  { category: "display", title: "Wooden Chess Board Display Stand", price: 89, woodType: "Walnut", material: "Walnut", tags: ["display","stand","wooden"], featured: true },
  { category: "display", title: "Wall-Mounted Chess Board Display Shelf", price: 129, woodType: "Oak", material: "Oak Wood", tags: ["display","wall","shelf"] },
  { category: "display", title: "Glass Chess Display Dome", price: 199, woodType: "N/A", material: "Glass and Brass", tags: ["display","glass","dome"] },
  { category: "display", title: "Rotating Chess Display Stand", price: 109, woodType: "Mahogany", material: "Mahogany", tags: ["display","rotating","stand"] },
  { category: "display", title: "LED-Lit Chess Display Case", price: 249, woodType: "N/A", material: "Acrylic with LED", tags: ["display","led","case"], featured: true },
  { category: "display", title: "Collector Chess Display Cabinet", price: 299, woodType: "Cherry", material: "Cherry Wood and Glass", tags: ["display","cabinet","collector"] },
  { category: "display", title: "Floating Wall Shelf for Chess Display", price: 79, woodType: "Walnut", material: "Walnut", tags: ["display","wall","floating"] },
  { category: "display", title: "Chess Piece Display Riser", price: 59, woodType: "Maple", material: "Maple", tags: ["display","riser"] },
  { category: "strategy-games", title: "Luxury Backgammon Set — Walnut", price: 249, woodType: "Walnut", material: "Walnut and Maple", tags: ["backgammon","luxury","wooden"], featured: true },
  { category: "strategy-games", title: "Professional Go Board Game Set", price: 189, woodType: "Shin Kaya", material: "Shin Kaya Wood", tags: ["go","board","professional"], featured: true },
  { category: "strategy-games", title: "Mahjong Set — Premium Bone and Bamboo", price: 299, woodType: "Bamboo", material: "Bone and Bamboo", tags: ["mahjong","premium","bone"] },
  { category: "strategy-games", title: "Wooden Mancala Strategy Game", price: 49, woodType: "Sheesham", material: "Sheesham Wood", tags: ["mancala","wooden","strategy"] },
  { category: "strategy-games", title: "Classic Wooden Checkers Set", price: 59, woodType: "Walnut", material: "Walnut and Maple", tags: ["checkers","classic","wooden"] },
  { category: "strategy-games", title: "Artisan Wooden Dominoes Set", price: 69, woodType: "Ebony", material: "Ebony Wood", tags: ["dominoes","artisan","wooden"] },
  { category: "strategy-games", title: "Luxury Backgammon Set — Leather", price: 329, woodType: "N/A", material: "Leather and Wood", tags: ["backgammon","leather","luxury"] },
  { category: "strategy-games", title: "Go Stones Set — Yunzi and Slate", price: 89, woodType: "N/A", material: "Yunzi and Slate", tags: ["go","stones","yunzi"] },
  { category: "strategy-games", title: "Deluxe Backgammon Set with Cups", price: 219, woodType: "Mahogany", material: "Mahogany and Leather", tags: ["backgammon","deluxe","mahogany"] },
  { category: "game-room", title: "Chess Table Mat — Premium Felt", price: 39, woodType: "N/A", material: "Premium Felt", tags: ["table","mat","felt"], featured: true },
  { category: "game-room", title: "Leather Game Room Storage Ottoman", price: 199, woodType: "N/A", material: "Leather", tags: ["storage","leather","ottoman"] },
  { category: "game-room", title: "Wooden Drawer Organizer for Chess", price: 69, woodType: "Walnut", material: "Walnut", tags: ["organizer","drawer","walnut"] },
  { category: "game-room", title: "Chess Artwork — Framed Print", price: 89, woodType: "N/A", material: "Framed Print", tags: ["decor","artwork","framed"] },
  { category: "game-room", title: "Premium Chess Table — Solid Wood", price: 499, woodType: "Walnut", material: "Solid Walnut", tags: ["table","premium","solid-wood"], featured: true },
  { category: "game-room", title: "Game Storage Cabinet — 3 Drawer", price: 279, woodType: "Cherry", material: "Cherry Wood", tags: ["storage","cabinet","cherry"] },
  { category: "game-room", title: "Chess-Themed Bookends — Brass", price: 79, woodType: "N/A", material: "Brass", tags: ["decor","bookends","brass"] },
  { category: "gifts", title: "Luxury Chess Gift Set — Complete Bundle", price: 299, woodType: "Walnut", material: "Walnut Chess Set + Storage + Care Kit", tags: ["gift","bundle","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Father's Day Chess Gift Bundle", price: 249, woodType: "Sheesham", material: "Sheesham Chess Set + Storage Box", tags: ["gift","fathers-day","bundle"], giftEligible: true },
  { category: "gifts", title: "Anniversary Luxury Chess Gift Set", price: 399, woodType: "Rosewood", material: "Rosewood Chess Set + Display Case", tags: ["gift","anniversary","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Retirement Chess Collector Gift", price: 449, woodType: "Ebony", material: "Ebony Chess Set + Storage Cabinet", tags: ["gift","retirement","collector"], giftEligible: true },
  { category: "gifts", title: "Christmas Chess Gift Set", price: 199, woodType: "Walnut", material: "Walnut Chess Set + Care Kit", tags: ["gift","christmas","bundle"], giftEligible: true },
  { category: "gifts", title: "Collector's Chess Gift Edition", price: 549, woodType: "Bud Rosewood", material: "Bud Rosewood Set + Display Dome", tags: ["gift","collector","premium"], featured: true, giftEligible: true },
  { category: "gifts", title: "Executive Chess Gift Set", price: 329, woodType: "Mahogany", material: "Mahogany Set + Leather Case", tags: ["gift","executive","luxury"], giftEligible: true },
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

async function dlBatch(tasks, bs = 15) {
  let ok = 0, fail = 0;
  for (let i = 0; i < tasks.length; i += bs) {
    const batch = tasks.slice(i, i + bs);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) { if (r.ok) ok++; else fail++; }
    process.stdout.write(".");
  }
  console.log("");
  return { ok, fail };
}

async function run() {
  console.log("=== Shopify JSON Crawler ===\n");
  console.log("Phase 1: Crawling Shopify stores via products.json API...\n");

  const results = await Promise.allSettled(
    SHOPIFY_SOURCES.map(s => crawlShopifyStore(s.host, s.categoryMap))
  );

  let scraped = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const name = SHOPIFY_SOURCES[i].host;
    if (r.status === "fulfilled" && r.value.length > 0) {
      console.log(`\n[${name}] ${r.value.length} products scraped`);
      scraped.push(...r.value);
    } else {
      console.log(`\n[${name}] no results`);
    }
  }

  // Dedup by handle + title
  const seen = new Set();
  scraped = scraped.filter(p => {
    const key = (p._handle || "") + "|" + p.title.toLowerCase().slice(0, 40);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`\nTotal unique scraped: ${scraped.length}`);

  // Count per category
  const catCounts = {};
  for (const p of scraped) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  console.log("Scraped categories:", JSON.stringify(catCounts));

  // Fallback to fill gaps (ensure 80+ total, 10+ per category)
  console.log("\nPhase 2: Fallback products...\n");
  const fallback = [];
  let fbc = {};
  const targets = { "chess-sets": 20, "accessories": 15, "display": 10, "strategy-games": 10, "game-room": 8, "gifts": 8 };

  for (const fp of FALLBACK) {
    const cur = catCounts[fp.category] || 0;
    const need = targets[fp.category] || 8;
    if (cur < need) {
      const prefix = fp.category.split("-").map(w => w[0].toUpperCase()).join("");
      if (!fbc[fp.category]) fbc[fp.category] = 0;
      fbc[fp.category]++;
      const id = `RB-${prefix}-${String(fbc[fp.category]).padStart(3, "0")}`;
      fallback.push({
        id, slug: slugify(fp.title), title: fp.title,
        description: `The ${fp.title} is a premium-quality addition to any collection. Crafted from ${fp.material}.`,
        category: fp.category, subcategory: fp.subcategory,
        price: fp.price,
        compareAtPrice: fp.price > 200 ? Math.round(fp.price * 1.25) : undefined,
        images: [], sourceUrl: "https://theroyalboard.com", sourceSite: "curated",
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
        _isFallback: true,
      });
      catCounts[fp.category] = (catCounts[fp.category] || 0) + 1;
    }
  }
  console.log(`Fallback generated: ${fallback.length}`);

  // Assign IDs to scraped
  let sc = {};
  for (const p of scraped) {
    const prefix = p.category.split("-").map(w => w[0].toUpperCase()).join("");
    if (!sc[p.category]) sc[p.category] = 0;
    sc[p.category]++;
    p.id = `RB-${prefix}-S${String(sc[p.category]).padStart(3, "0")}`;
    p.slug = slugify(p.title);
    if (!p.specifications) p.specifications = {};
    p.rating = Math.round((4.3 + Math.random() * 0.6) * 10) / 10;
    p.reviewCount = Math.floor(Math.random() * 60) + 3;
    p.featured = sc[p.category] <= 2;
    p.giftEligible = p.category === "gifts" || p.price > 150;
    p.compareAtPrice = p.price > 200 ? Math.round(p.price * 1.2) : undefined;
    p._isFallback = false;
    delete p._handle;
  }

  const all = [...scraped, ...fallback];
  console.log(`\nTotal: ${all.length} (scraped: ${scraped.length}, fallback: ${fallback.length})`);

  // Phase 3: Download images
  console.log("\nPhase 3: Downloading images...\n");

  // Scraped images
  const sTasks = [];
  for (const p of all) {
    if (p._isFallback) continue;
    const numImgs = Math.min(4, p.images.length);
    for (let i = 0; i < numImgs; i++) {
      const url = p.images[i];
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG_DIR, fn);
      const lp = `/images/products/${fn}`;
      const idx = i;
      sTasks.push(async () => {
        const ok = await downloadImage(url, fp);
        if (ok) p.images[idx] = lp;
        return { ok };
      });
    }
  }
  console.log(`Scraped image tasks: ${sTasks.length}`);
  const sRes = await dlBatch(sTasks, 12);
  console.log(`Scraped: ${sRes.ok} ok, ${sRes.fail} fail`);

  // Fallback images
  const fTasks = [];
  let fImgCounter = 0;
  for (const p of all) {
    if (!p._isFallback) continue;
    const pk = p.category.includes("chess") ? "chess" : p.category === "accessories" ? "accessories" : p.category === "display" ? "display" : p.category === "strategy-games" ? "strategy" : p.category === "game-room" ? "gameroom" : "gifts";
    const pool = UNSPLASH[pk] || UNSPLASH.chess;
    for (let i = 0; i < 3; i++) {
      fImgCounter++;
      const imgId = pool[fImgCounter % pool.length];
      const url = unsUrl(imgId);
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG_DIR, fn);
      const lp = `/images/products/${fn}`;
      p.images.push(lp);
      fTasks.push(async () => {
        const ok = await downloadImage(url, fp);
        if (!ok) { const idx = p.images.indexOf(lp); if (idx !== -1) p.images[idx] = url; }
        return { ok };
      });
    }
  }
  console.log(`Fallback image tasks: ${fTasks.length}`);
  const fRes = await dlBatch(fTasks, 20);
  console.log(`Fallback: ${fRes.ok} ok, ${fRes.fail} fail`);

  // Ensure images
  for (const p of all) {
    if (!p.images || p.images.length === 0) {
      const pool = UNSPLASH.chess;
      p.images = [unsUrl(pool[Math.floor(Math.random() * pool.length)])];
    }
    delete p._isFallback;
  }

  // Write
  fs.writeFileSync(path.join(OUT_DIR, "products.json"), JSON.stringify(all, null, 2));

  // Stats
  const cs = {}; for (const p of all) cs[p.category] = (cs[p.category] || 0) + 1;
  console.log("\nCategories:");
  for (const [k, v] of Object.entries(cs)) console.log(`  ${k}: ${v}`);
  const ss = {}; for (const p of all) ss[p.sourceSite] = (ss[p.sourceSite] || 0) + 1;
  console.log("Sources:");
  for (const [k, v] of Object.entries(ss)) console.log(`  ${k}: ${v}`);
  const li = fs.readdirSync(IMG_DIR).filter(f => f.endsWith(".jpg") || f.endsWith(".png")).length;
  console.log(`\nLocal images: ${li}`);
  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
