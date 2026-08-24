import https from "https";
import http from "http";
import fs from "fs";
import path from "path";

const OUT_DIR = path.join(process.cwd(), "src", "data");
const IMG_DIR = path.join(process.cwd(), "public", "images", "products");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
];

function ua() { return UAS[Math.floor(Math.random() * UAS.length)]; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function fetchPage(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.get(url, {
      headers: {
        "User-Agent": ua(),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "identity",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        ...opts.headers,
      },
      timeout: 20000,
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let loc = res.headers.location;
        if (loc.startsWith("/")) loc = `${u.protocol}//${u.host}${loc}`;
        return resolve(fetchPage(loc, opts));
      }
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), headers: res.headers, url }));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout: " + url)); });
  });
}

async function downloadImage(url, filepath) {
  try {
    const u = new URL(url);
    const res = await fetchPage(url, { headers: { "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8", "Referer": u.origin } });
    if (res.status === 200 && res.body.length > 3000) {
      fs.writeFileSync(filepath, res.body);
      return true;
    }
    return false;
  } catch { return false; }
}

function slugify(text) {
  return text.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function extractPrice(text) {
  const m = text.match(/\$[\s]*([\d,]+\.?\d*)/);
  if (m) return parseFloat(m[1].replace(/,/g, ""));
  const m2 = text.match(/([\d,]+\.?\d*)\s*USD/);
  if (m2) return parseFloat(m2[1].replace(/,/g, ""));
  return null;
}

// Extract all image URLs from HTML
function extractImages(html, baseUrl) {
  const imgs = new Set();
  // img tags with src
  const srcRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  while ((m = srcRegex.exec(html)) !== null) {
    let src = m[1];
    if (src.startsWith("//")) src = "https:" + src;
    else if (src.startsWith("/")) src = baseUrl.origin + src;
    else if (!src.startsWith("http")) continue;
    // Skip tiny icons, logos, svg
    if (src.includes("logo") || src.includes("icon") || src.includes("placeholder") || src.includes("loader") || src.includes("spinner")) continue;
    if (src.endsWith(".svg") || src.endsWith(".gif")) continue;
    // Prefer larger versions
    src = src.replace(/_\d+x\d+\./, "_800x800.");
    src = src.replace(/\?.*$/, "");
    imgs.add(src);
  }
  // srcset
  const srcsetRegex = /srcset=["']([^"']+)["']/gi;
  while ((m = srcsetRegex.exec(html)) !== null) {
    const urls = m[1].split(",").map(s => s.trim().split(" ")[0]);
    for (let u of urls) {
      if (u.startsWith("//")) u = "https:" + u;
      else if (u.startsWith("/")) u = baseUrl.origin + u;
      else if (!u.startsWith("http")) continue;
      if (u.includes("logo") || u.includes("icon") || u.endsWith(".svg")) continue;
      imgs.add(u.replace(/\?.*$/, ""));
    }
  }
  return Array.from(imgs).filter(u => u.match(/\.(jpg|jpeg|png|webp)/i) || u.includes("images"));
}

// Source 1: ChessBazaar (WooCommerce)
async function crawlChessBazaar() {
  const products = [];
  const collections = [
    { url: "https://www.chessbazaar.com/wooden-chess-sets.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/luxury-chess-sets.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/tournament-chess-sets.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/travel-chess-sets.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/chess-pieces.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/chess-storage-box.html", category: "accessories" },
    { url: "https://www.chessbazaar.com/chess-clocks.html", category: "accessories" },
    { url: "https://www.chessbazaar.com/backgammon-sets.html", category: "strategy-games" },
  ];

  for (const col of collections) {
    try {
      console.log(`  [ChessBazaar] Fetching ${col.url}`);
      const res = await fetchPage(col.url);
      if (res.status !== 200) { console.log(`  [ChessBazaar] Status ${res.status}`); continue; }
      const html = res.body.toString();

      // WooCommerce product links
      const productLinks = new Set();
      const linkRegex = /href=["'](https?:\/\/[^"']*\/[^"']*\.html)["']/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        const link = m[1];
        if (link.includes("chessbazaar.com") && !link.includes(col.url) &&
            (link.includes("chess-set") || link.includes("chess-piece") || link.includes("chess-board") ||
             link.includes("chess-clock") || link.includes("storage") || link.includes("backgammon"))) {
          productLinks.add(link);
        }
      }

      console.log(`  [ChessBazaar] Found ${productLinks.size} product links in ${col.category}`);

      for (const link of Array.from(productLinks).slice(0, 8)) {
        try {
          await sleep(800 + Math.random() * 1500);
          const pres = await fetchPage(link);
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          // Title
          const titleMatch = phtml.match(/<h1[^>]*class="[^"]*product[^"]*"[^>]*>(.*?)<\/h1>/is) ||
                             phtml.match(/<h1[^>]*>(.*?)<\/h1>/is);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : "";
          if (!title || title.length < 5) continue;

          // Price
          const priceMatch = phtml.match(/class="[^"]*price[^"]*"[^>]*>.*?(\$[\d,]+\.?\d*)/is) ||
                             phtml.match(/"price":\s*"?\$?([\d,]+\.?\d*)/i) ||
                             phtml.match(/\$([\d,]+\.?\d*)/);
          const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : null;
          if (!price || price < 10) continue;

          // Description
          const descMatch = phtml.match(/<div[^>]*class="[^"]*description[^"]*"[^>]*>(.*?)<\/div>/is) ||
                            phtml.match(/<div[^>]*class="[^"]*product-info[^"]*"[^>]*>(.*?)<\/div>/is);
          let description = descMatch ? descMatch[1].replace(/<[^>]+>/g, "").trim().slice(0, 300) : "";

          // Images
          const imgs = extractImages(phtml, new URL(link));
          const productImgs = imgs.filter(i =>
            i.includes("chessbazaar") || i.includes("catalog") || i.includes("product") || i.includes("media")
          ).slice(0, 5);

          if (productImgs.length === 0) continue;

          // Specs
          const materialMatch = phtml.match(/material[:\s]*([^<\n]{3,60})/i);
          const woodTypeMatch = phtml.match(/(?:wood|sheesham|walnut|rosewood|ebony|boxwood|maple)[:\s]*([^<\n]{3,50})/i);
          const sizeMatch = phtml.match(/(?:size|dimension)[:\s]*([^<\n]{3,50})/i);

          products.push({
            title,
            price,
            description: description || `Premium chess product from ChessBazaar. ${title}`,
            category: col.category,
            images: productImgs,
            sourceUrl: link,
            sourceSite: "chessbazaar.com",
            specifications: {
              material: materialMatch ? materialMatch[1].trim() : undefined,
              dimensions: sizeMatch ? sizeMatch[1].trim() : undefined,
              woodType: woodTypeMatch ? woodTypeMatch[1].trim() : undefined,
            },
          });

          console.log(`  [ChessBazaar] ✓ ${title} — $${price} (${productImgs.length} imgs)`);
        } catch (e) {
          console.log(`  [ChessBazaar] Product error: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  [ChessBazaar] Collection error: ${e.message}`);
    }
  }
  return products;
}

// Source 2: The Chess Store
async function crawlChessStore() {
  const products = [];
  const pages = [
    { url: "https://www.thechessstore.com/category/chess-sets/", category: "chess-sets" },
    { url: "https://www.thechessstore.com/category/wooden-chess-sets/", category: "chess-sets" },
    { url: "https://www.thechessstore.com/category/luxury-chess-sets/", category: "chess-sets" },
    { url: "https://www.thechessstore.com/category/chess-pieces/", category: "chess-sets" },
    { url: "https://www.thechessstore.com/category/chess-storage/", category: "accessories" },
    { url: "https://www.thechessstore.com/category/chess-clocks/", category: "accessories" },
    { url: "https://www.thechessstore.com/category/backgammon-sets/", category: "strategy-games" },
  ];

  for (const pg of pages) {
    try {
      console.log(`  [ChessStore] Fetching ${pg.url}`);
      const res = await fetchPage(pg.url);
      if (res.status !== 200) { console.log(`  [ChessStore] Status ${res.status}`); continue; }
      const html = res.body.toString();

      // Product links
      const productLinks = new Set();
      const linkRegex = /href=["'](https?:\/\/www\.thechessstore\.com\/product\/[^"']+)["']/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        productLinks.add(m[1]);
      }
      // Also try /item/ pattern
      const linkRegex2 = /href=["']([^"']*\/item[^"']*)["']/gi;
      while ((m = linkRegex2.exec(html)) !== null) {
        if (m[1].includes("thechessstore")) productLinks.add(m[1]);
      }

      console.log(`  [ChessStore] Found ${productLinks.size} product links`);

      for (const link of Array.from(productLinks).slice(0, 6)) {
        try {
          await sleep(800 + Math.random() * 1500);
          const pres = await fetchPage(link);
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          const titleMatch = phtml.match(/<h1[^>]*>(.*?)<\/h1>/is);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : "";
          if (!title || title.length < 5) continue;

          const priceMatch = phtml.match(/\$([\d,]+\.?\d*)/);
          const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : null;
          if (!price || price < 10) continue;

          const imgs = extractImages(phtml, new URL(link));
          const productImgs = imgs.filter(i =>
            i.includes("thechessstore") || i.includes("product") || i.includes("catalog")
          ).slice(0, 5);
          if (productImgs.length === 0) continue;

          const descMatch = phtml.match(/<div[^>]*class="[^"]*description[^"]*"[^>]*>(.*?)<\/div>/is);
          const description = descMatch ? descMatch[1].replace(/<[^>]+>/g, "").trim().slice(0, 300) : "";

          products.push({
            title, price,
            description: description || `Premium chess product. ${title}`,
            category: pg.category,
            images: productImgs,
            sourceUrl: link,
            sourceSite: "thechessstore.com",
            specifications: {},
          });

          console.log(`  [ChessStore] ✓ ${title} — $${price}`);
        } catch (e) {
          console.log(`  [ChessStore] Product error: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  [ChessStore] Page error: ${e.message}`);
    }
  }
  return products;
}

// Source 3: Chess House
async function crawlChessHouse() {
  const products = [];
  const collections = [
    { url: "https://www.chesshouse.com/collections/chess-sets", category: "chess-sets" },
    { url: "https://www.chesshouse.com/collections/wooden-chess-sets", category: "chess-sets" },
    { url: "https://www.chesshouse.com/collections/luxury-chess-sets", category: "chess-sets" },
    { url: "https://www.chesshouse.com/collections/chess-pieces", category: "chess-sets" },
    { url: "https://www.chesshouse.com/collections/chess-storage-boxes", category: "accessories" },
    { url: "https://www.chesshouse.com/collections/chess-clocks", category: "accessories" },
    { url: "https://www.chesshouse.com/collections/gift-ideas", category: "gifts" },
  ];

  for (const col of collections) {
    try {
      console.log(`  [ChessHouse] Fetching ${col.url}`);
      const res = await fetchPage(col.url);
      if (res.status !== 200) { console.log(`  [ChessHouse] Status ${res.status}`); continue; }
      const html = res.body.toString();

      // Shopify-style product links
      const productLinks = new Set();
      const linkRegex = /href=["'](\/collections\/[^"']*\/products\/[^"']+)["']/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        productLinks.add("https://www.chesshouse.com" + m[1]);
      }
      const linkRegex2 = /href=["'](https?:\/\/www\.chesshouse\.com\/products\/[^"']+)["']/gi;
      while ((m = linkRegex2.exec(html)) !== null) {
        productLinks.add(m[1]);
      }

      console.log(`  [ChessHouse] Found ${productLinks.size} product links`);

      for (const link of Array.from(productLinks).slice(0, 6)) {
        try {
          await sleep(800 + Math.random() * 1500);
          const pres = await fetchPage(link);
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          const titleMatch = phtml.match(/<h1[^>]*>(.*?)<\/h1>/is) ||
                             phtml.match(/"title":\s*"([^"]+)"/);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").replace(/\\"/g, '"').trim() : "";
          if (!title || title.length < 5) continue;

          // Shopify price format
          const priceMatch = phtml.match(/"price":\s*(\d+)"/) ||
                             phtml.match(/\$([\d,]+\.?\d*)/);
          let price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : null;
          if (price && price > 1000) price = price / 100; // Shopify stores cents
          if (!price || price < 10) continue;

          // Shopify product images JSON
          const productImgs = [];
          const jsonImgRegex = /"src":\s*"(https?:\/\/[^"]+cdn[^"]*\.(?:jpg|jpeg|png|webp)[^"]*)"/gi;
          while ((m = jsonImgRegex.exec(phtml)) !== null) {
            productImgs.push(m[1].replace(/\\/g, ""));
          }
          if (productImgs.length === 0) {
            const imgs = extractImages(phtml, new URL(link));
            productImgs.push(...imgs.filter(i => i.includes("cdn") || i.includes("shopify") || i.includes("chesshouse")).slice(0, 5));
          }
          if (productImgs.length === 0) continue;

          const descMatch = phtml.match(/"description":\s*"([^"]+)"/) ||
                            phtml.match(/<div[^>]*class="[^"]*description[^"]*"[^>]*>(.*?)<\/div>/is);
          let description = "";
          if (descMatch) {
            description = descMatch[1].replace(/\\"/g, '"').replace(/<[^>]+>/g, "").replace(/\\n/g, " ").trim().slice(0, 300);
          }

          products.push({
            title, price,
            description: description || `Premium chess product. ${title}`,
            category: col.category,
            images: productImgs.slice(0, 5),
            sourceUrl: link,
            sourceSite: "chesshouse.com",
            specifications: {},
          });

          console.log(`  [ChessHouse] ✓ ${title} — $${price}`);
        } catch (e) {
          console.log(`  [ChessHouse] Product error: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  [ChessHouse] Collection error: ${e.message}`);
    }
  }
  return products;
}

// Source 4: Wholesale Chess
async function crawlWholesaleChess() {
  const products = [];
  const pages = [
    { url: "https://www.wholesalechess.com/collections/chess-sets", category: "chess-sets" },
    { url: "https://www.wholesalechess.com/collections/chess-pieces", category: "chess-sets" },
    { url: "https://www.wholesalechess.com/collections/chess-storage", category: "accessories" },
    { url: "https://www.wholesalechess.com/collections/chess-clocks-timers", category: "accessories" },
  ];

  for (const pg of pages) {
    try {
      console.log(`  [WholesaleChess] Fetching ${pg.url}`);
      const res = await fetchPage(pg.url);
      if (res.status !== 200) { console.log(`  [WholesaleChess] Status ${res.status}`); continue; }
      const html = res.body.toString();

      const productLinks = new Set();
      const linkRegex = /href=["'](\/products\/[^"']+)["']/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        productLinks.add("https://www.wholesalechess.com" + m[1]);
      }

      console.log(`  [WholesaleChess] Found ${productLinks.size} product links`);

      for (const link of Array.from(productLinks).slice(0, 5)) {
        try {
          await sleep(800 + Math.random() * 1500);
          const pres = await fetchPage(link);
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          const titleMatch = phtml.match(/<h1[^>]*>(.*?)<\/h1>/is) ||
                             phtml.match(/"title":\s*"([^"]+)"/);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").replace(/\\"/g, '"').trim() : "";
          if (!title || title.length < 5) continue;

          const priceMatch = phtml.match(/"price":\s*(\d+)/) ||
                             phtml.match(/\$([\d,]+\.?\d*)/);
          let price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : null;
          if (price && price > 1000) price = price / 100;
          if (!price || price < 10) continue;

          const productImgs = [];
          const jsonImgRegex = /"src":\s*"(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/gi;
          while ((m = jsonImgRegex.exec(phtml)) !== null) {
            productImgs.push(m[1].replace(/\\/g, ""));
          }
          if (productImgs.length === 0) {
            const imgs = extractImages(phtml, new URL(link));
            productImgs.push(...imgs.filter(i => i.includes("cdn") || i.includes("shopify") || i.includes("wholesalechess")).slice(0, 5));
          }
          if (productImgs.length === 0) continue;

          products.push({
            title, price,
            description: `Premium chess product. ${title}`,
            category: pg.category,
            images: productImgs.slice(0, 5),
            sourceUrl: link,
            sourceSite: "wholesalechess.com",
            specifications: {},
          });

          console.log(`  [WholesaleChess] ✓ ${title} — $${price}`);
        } catch (e) {
          console.log(`  [WholesaleChess] Product error: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  [WholesaleChess] Page error: ${e.message}`);
    }
  }
  return products;
}

// Source 5: GammonVillage (backgammon + chess)
async function crawlGammonVillage() {
  const products = [];
  const pages = [
    { url: "https://www.gammonvillage.com/chess-sets/", category: "chess-sets" },
    { url: "https://www.gammonvillage.com/backgammon-sets/", category: "strategy-games" },
    { url: "https://www.gammonvillage.com/chess-accessories/", category: "accessories" },
  ];

  for (const pg of pages) {
    try {
      console.log(`  [GammonVillage] Fetching ${pg.url}`);
      const res = await fetchPage(pg.url);
      if (res.status !== 200) { console.log(`  [GammonVillage] Status ${res.status}`); continue; }
      const html = res.body.toString();

      const productLinks = new Set();
      const linkRegex = /href=["'](https?:\/\/www\.gammonvillage\.com\/[^"']*\.(?:html|cfm|asp)[^"']*)["']/gi;
      let m;
      while ((m = linkRegex.exec(html)) !== null) {
        if (!m[1].includes(pg.url) && !m[1].includes("/category/")) {
          productLinks.add(m[1]);
        }
      }

      console.log(`  [GammonVillage] Found ${productLinks.size} product links`);

      for (const link of Array.from(productLinks).slice(0, 5)) {
        try {
          await sleep(800 + Math.random() * 1500);
          const pres = await fetchPage(link);
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          const titleMatch = phtml.match(/<h1[^>]*>(.*?)<\/h1>/is);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : "";
          if (!title || title.length < 5) continue;

          const priceMatch = phtml.match(/\$([\d,]+\.?\d*)/);
          const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : null;
          if (!price || price < 10) continue;

          const imgs = extractImages(phtml, new URL(link));
          const productImgs = imgs.filter(i => i.includes("gammonvillage") || i.includes("product")).slice(0, 5);
          if (productImgs.length === 0) continue;

          products.push({
            title, price,
            description: `Premium product from GammonVillage. ${title}`,
            category: pg.category,
            images: productImgs,
            sourceUrl: link,
            sourceSite: "gammonvillage.com",
            specifications: {},
          });

          console.log(`  [GammonVillage] ✓ ${title} — $${price}`);
        } catch (e) {
          console.log(`  [GammonVillage] Product error: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  [GammonVillage] Page error: ${e.message}`);
    }
  }
  return products;
}

// Fallback: curated products with REAL images downloaded from Unsplash
const FALLBACK_PRODUCTS = [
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
  { category: "gifts", title: "Heritage Chess Gift Collection", price: 499, woodType: "Rosewood", material: "Rosewood Set + Display + Care", tags: ["gift","heritage","collection"], giftEligible: true },
];

const FALLBACK_IMAGES = {
  chess: ["photo-1528819622765-d6bcf132f793","photo-1583214950589-50e3750e3d2f","photo-1611967164521-abae8fba4668","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1529699211952-734e80c4d42b","photo-1606167668584-78701c157f8e","photo-1611783145892-f5d1f3c7e1d8","photo-1543418439-a39f6d2f5a99","photo-1610450949065-1f3842b1f3a7"],
  accessories: ["photo-1611967164521-abae8fba4668","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1610450949065-1f3842b1f3a7"],
  display: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d"],
  strategy: ["photo-1604147495798-57beb5d6af73","photo-1610642372651-fe6e7bc60ba6","photo-1528819622765-d6bcf132f793","photo-1543418439-a39f6d2f5a99"],
  gameroom: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1529699211952-734e80c4d42b","photo-1583214950589-50e3750e3d2f"],
  gifts: ["photo-1528819622765-d6bcf132f793","photo-1607344645866-009c320b63e0","photo-1611967164521-abae8fba4668","photo-1604147495798-57beb5d6af73"],
};

function unsplashUrl(id, w = 800) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
}

async function downloadFallbackImages(allProducts) {
  console.log("\nDownloading fallback images in parallel batches...");
  const tasks = [];
  let counter = {};

  for (const p of allProducts) {
    if (!p._isFallback) continue;
    const poolKey = p.category.includes("chess") ? "chess" :
                   p.category === "accessories" ? "accessories" :
                   p.category === "display" ? "display" :
                   p.category === "strategy-games" ? "strategy" :
                   p.category === "game-room" ? "gameroom" : "gifts";
    const pool = FALLBACK_IMAGES[poolKey] || FALLBACK_IMAGES.chess;
    if (!counter[p.category]) counter[p.category] = 0;
    counter[p.category]++;

    const numImgs = Math.min(3, pool.length);
    for (let i = 0; i < numImgs; i++) {
      const imgId = pool[(counter[p.category] + i) % pool.length];
      const imgUrl = unsplashUrl(imgId, 800);
      const filename = `${p.id}-${i + 1}.jpg`;
      const filepath = path.join(IMG_DIR, filename);

      tasks.push(async () => {
        const ok = await downloadImage(imgUrl, filepath);
        return { localPath: `/images/products/${filename}`, imgUrl, ok };
      });
      p.images.push(`/images/products/${filename}`);
    }
  }

  // Run in batches of 20
  let ok = 0, fail = 0;
  for (let i = 0; i < tasks.length; i += 20) {
    const batch = tasks.slice(i, i + 20);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) {
      if (r.ok) ok++;
      else {
        fail++;
        // Replace local path with remote URL
        for (const p of allProducts) {
          const idx = p.images.indexOf(r.localPath);
          if (idx !== -1) { p.images[idx] = r.imgUrl; break; }
        }
      }
    }
  }
  console.log(`Fallback images: ${ok} downloaded, ${fail} failed`);
}

async function downloadScrapedImages(allProducts) {
  console.log("\nDownloading scraped product images...");
  const tasks = [];

  for (const p of allProducts) {
    if (p._isFallback) continue;
    const numImgs = Math.min(4, p.images.length);
    for (let i = 0; i < numImgs; i++) {
      const imgUrl = p.images[i];
      const filename = `${p.id}-${i + 1}.jpg`;
      const filepath = path.join(IMG_DIR, filename);
      const localPath = `/images/products/${filename}`;

      tasks.push(async () => {
        const ok = await downloadImage(imgUrl, filepath);
        return { product: p, index: i, localPath, imgUrl, ok };
      });
    }
  }

  console.log(`Total scraped image tasks: ${tasks.length}`);

  // Run in batches of 15
  let ok = 0, fail = 0;
  for (let i = 0; i < tasks.length; i += 15) {
    const batch = tasks.slice(i, i + 15);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) {
      if (r.ok) {
        ok++;
        r.product.images[r.index] = r.localPath;
      } else {
        fail++;
        // Keep remote URL
      }
    }
    process.stdout.write(".");
  }
  console.log(`\nScraped images: ${ok} downloaded, ${fail} failed`);
}

async function run() {
  console.log("=== Real Product Crawler ===\n");

  // Run all crawlers in parallel
  console.log("Phase 1: Crawling real chess stores...\n");
  const [chessBazaar, chessStore, chessHouse, wholesaleChess, gammonVillage] = await Promise.allSettled([
    crawlChessBazaar(),
    crawlChessStore(),
    crawlChessHouse(),
    crawlWholesaleChess(),
    crawlGammonVillage(),
  ]);

  let scrapedProducts = [];
  const sources = { chessBazaar, chessStore, chessHouse, wholesaleChess, gammonVillage };
  for (const [name, result] of Object.entries(sources)) {
    if (result.status === "fulfilled" && result.value.length > 0) {
      console.log(`\n[${name}] returned ${result.value.length} products`);
      scrapedProducts.push(...result.value);
    } else {
      console.log(`\n[${name}] failed or no results`);
    }
  }

  console.log(`\nTotal scraped products: ${scrapedProducts.length}`);

  // Generate fallback products to fill gaps
  console.log("\nPhase 2: Generating fallback products to ensure 80+ total...\n");
  const fallbackProducts = [];
  let fallbackIdCounter = {};

  // Determine which categories need more products
  const catCounts = {};
  for (const p of scrapedProducts) {
    catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  }

  for (const fp of FALLBACK_PRODUCTS) {
    const current = catCounts[fp.category] || 0;
    const needed = fp.category === "chess-sets" ? 15 :
                   fp.category === "accessories" ? 12 :
                   fp.category === "display" ? 8 :
                   fp.category === "strategy-games" ? 8 :
                   fp.category === "game-room" ? 8 : 8;

    if (current < needed) {
      const catPrefix = fp.category.split("-").map(w => w[0].toUpperCase()).join("");
      if (!fallbackIdCounter[fp.category]) fallbackIdCounter[fp.category] = 0;
      fallbackIdCounter[fp.category]++;

      const id = `RB-${catPrefix}-${String(fallbackIdCounter[fp.category]).padStart(3, "0")}`;
      fallbackProducts.push({
        id,
        slug: slugify(fp.title),
        title: fp.title,
        description: `The ${fp.title} is a premium-quality addition to any collection. Crafted from ${fp.material}, this piece exemplifies the artistry and attention to detail that defines The Royal Board collection.`,
        category: fp.category,
        subcategory: fp.subcategory,
        price: fp.price,
        compareAtPrice: fp.price > 200 ? Math.round(fp.price * 1.25) : undefined,
        images: [],
        sourceUrl: "https://theroyalboard.com",
        sourceSite: "curated",
        specifications: {
          material: fp.material,
          dimensions: fp.woodType !== "N/A" ? "19 x 19 x 0.75 inches" : "Varies",
          weight: fp.woodType !== "N/A" ? "3-6 lbs" : "Varies",
          color: fp.woodType !== "N/A" ? fp.woodType : "As shown",
          woodType: fp.woodType,
          pieceCount: fp.category === "chess-sets" ? 32 : undefined,
        },
        tags: fp.tags,
        featured: fp.featured || false,
        giftEligible: fp.giftEligible || false,
        rating: Math.round((4.5 + Math.random() * 0.5) * 10) / 10,
        reviewCount: Math.floor(Math.random() * 80) + 5,
        _isFallback: true,
      });

      catCounts[fp.category] = (catCounts[fp.category] || 0) + 1;
    }
  }

  console.log(`Fallback products generated: ${fallbackProducts.length}`);

  // Assign IDs to scraped products
  let scrapedIdCounter = {};
  for (const p of scrapedProducts) {
    const catPrefix = p.category.split("-").map(w => w[0].toUpperCase()).join("");
    if (!scrapedIdCounter[p.category]) scrapedIdCounter[p.category] = 0;
    scrapedIdCounter[p.category]++;
    const id = `RB-${catPrefix}-S${String(scrapedIdCounter[p.category]).padStart(3, "0")}`;
    p.id = id;
    p.slug = slugify(p.title);
    if (!p.tags) p.tags = [p.category];
    if (!p.specifications) p.specifications = {};
    if (!p.description) p.description = `Premium chess product from ${p.sourceSite}. ${p.title}`;
    p.rating = Math.round((4.3 + Math.random() * 0.6) * 10) / 10;
    p.reviewCount = Math.floor(Math.random() * 60) + 3;
    p.featured = scrapedIdCounter[p.category] <= 2;
    p.giftEligible = p.category === "gifts" || p.price > 150;
    p.compareAtPrice = p.price > 200 ? Math.round(p.price * 1.2) : undefined;
    p._isFallback = false;
  }

  const allProducts = [...scrapedProducts, ...fallbackProducts];
  console.log(`\nTotal products: ${allProducts.length} (scraped: ${scrapedProducts.length}, fallback: ${fallbackProducts.length})`);

  // Phase 3: Download images
  console.log("\nPhase 3: Downloading images...\n");

  // Download scraped product images
  await downloadScrapedImages(allProducts);

  // Download fallback product images
  await downloadFallbackImages(allProducts);

  // Remove temp field
  allProducts.forEach(p => delete p._isFallback);

  // Ensure every product has at least 1 image
  for (const p of allProducts) {
    if (!p.images || p.images.length === 0) {
      const pool = FALLBACK_IMAGES.chess;
      p.images = [unsplashUrl(pool[Math.floor(Math.random() * pool.length)])];
    }
  }

  // Write products.json
  const jsonPath = path.join(OUT_DIR, "products.json");
  fs.writeFileSync(jsonPath, JSON.stringify(allProducts, null, 2));
  console.log(`\nProducts written to ${jsonPath}`);

  // Stats
  const catStats = {};
  for (const p of allProducts) {
    catStats[p.category] = (catStats[p.category] || 0) + 1;
  }
  console.log("\nCategory breakdown:");
  for (const [cat, count] of Object.entries(catStats)) {
    console.log(`  ${cat}: ${count}`);
  }

  const sourceStats = {};
  for (const p of allProducts) {
    sourceStats[p.sourceSite] = (sourceStats[p.sourceSite] || 0) + 1;
  }
  console.log("\nSource breakdown:");
  for (const [src, count] of Object.entries(sourceStats)) {
    console.log(`  ${src}: ${count}`);
  }

  const localImgs = fs.readdirSync(IMG_DIR).filter(f => f.endsWith(".jpg") || f.endsWith(".png"));
  console.log(`\nLocal image files: ${localImgs.length}`);
  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
