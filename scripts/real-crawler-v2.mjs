import https from "https";
import http from "http";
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
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
];

function ua() { return UAS[Math.floor(Math.random() * UAS.length)]; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function slugify(t) { return t.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80); }

function fetchPage(url, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === "https:" ? https : http;
    const headers = {
      "User-Agent": ua(),
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Accept-Encoding": "identity",
      "Connection": "keep-alive",
      "Upgrade-Insecure-Requests": "1",
      "sec-ch-ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"Windows"',
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-User": "?1",
      ...extraHeaders,
    };
    const req = lib.get(url, { headers, timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let loc = res.headers.location;
        if (loc.startsWith("/")) loc = `${u.protocol}//${u.host}${loc}`;
        return resolve(fetchPage(loc, extraHeaders));
      }
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), headers: res.headers, url }));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
  });
}

async function downloadImage(url, filepath, referer) {
  try {
    const hdrs = { "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8", "Sec-Fetch-Dest": "image", "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Site": "cross-site" };
    if (referer) hdrs["Referer"] = referer;
    const res = await fetchPage(url, hdrs);
    if (res.status === 200 && res.body.length > 3000) { fs.writeFileSync(filepath, res.body); return true; }
    return false;
  } catch { return false; }
}

function extractImgs(html, baseUrl) {
  const imgs = new Set();
  const r1 = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  while ((m = r1.exec(html)) !== null) {
    let s = m[1];
    if (s.startsWith("//")) s = "https:" + s;
    else if (s.startsWith("/")) s = baseUrl.origin + s;
    else if (!s.startsWith("http")) continue;
    if (s.includes("logo") || s.includes("icon") || s.includes("placeholder") || s.includes("loader") || s.includes("blank")) continue;
    if (s.endsWith(".svg") || s.endsWith(".gif")) continue;
    imgs.add(s.replace(/\?.*$/, ""));
  }
  const r2 = /srcset=["']([^"']+)["']/gi;
  while ((m = r2.exec(html)) !== null) {
    for (let part of m[1].split(",")) {
      let u = part.trim().split(" ")[0];
      if (u.startsWith("//")) u = "https:" + u;
      else if (u.startsWith("/")) u = baseUrl.origin + u;
      else if (!u.startsWith("http")) continue;
      if (u.includes("logo") || u.endsWith(".svg")) continue;
      imgs.add(u.replace(/\?.*$/, ""));
    }
  }
  // Also try data-json product images (Shopify)
  const r3 = /"(?:src|image|original)":\s*"(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/gi;
  while ((m = r3.exec(html)) !== null) {
    imgs.add(m[1].replace(/\\/g, "").replace(/\?.*$/, ""));
  }
  return Array.from(imgs);
}

// --- Source: eBay ---
async function crawlEbay() {
  const products = [];
  const searches = [
    { q: "luxury wooden chess set", category: "chess-sets" },
    { q: "walnut chess board set", category: "chess-sets" },
    { q: "ebony chess pieces staunton", category: "chess-sets" },
    { q: "marble chess set luxury", category: "chess-sets" },
    { q: "chess storage box wooden", category: "accessories" },
    { q: "chess clock digital tournament", category: "accessories" },
    { q: "chess board display case", category: "display" },
    { q: "backgammon set wooden luxury", category: "strategy-games" },
    { q: "go board game set", category: "strategy-games" },
    { q: "mahjong set premium", category: "strategy-games" },
    { q: "chess gift set luxury", category: "gifts" },
    { q: "chess table game room", category: "game-room" },
  ];

  for (const s of searches) {
    try {
      const url = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(s.q)}&_sop=15&LH_PrefLoc=1&LH_Sold=0&LH_BIN=1`;
      console.log(`  [eBay] Searching: ${s.q}`);
      const res = await fetchPage(url);
      if (res.status !== 200) { console.log(`  [eBay] Status ${res.status}`); continue; }
      const html = res.body.toString();

      // eBay item links
      const itemLinks = new Set();
      const r = /href="(https?:\/\/www\.ebay\.com\/itm\/[^"]+)"/gi;
      let m;
      while ((m = r.exec(html)) !== null) {
        const link = m[1].split("?")[0];
        itemLinks.add(link);
      }
      console.log(`  [eBay] Found ${itemLinks.size} items`);

      for (const link of Array.from(itemLinks).slice(0, 4)) {
        try {
          await sleep(1200 + Math.random() * 2000);
          const pres = await fetchPage(link, { "Referer": "https://www.ebay.com/" });
          if (pres.status !== 200) continue;
          const phtml = pres.body.toString();

          // Title
          const tm = phtml.match(/<title>([^<]+)<\/title>/i) || phtml.match(/"title":"([^"]+)"/);
          let title = tm ? tm[1].replace(/\s*\|\s*eBay.*$/i, "").replace(/\| eBay$/i, "").trim() : "";
          if (!title || title.length < 8) continue;

          // Price
          const pm = phtml.match(/\$([\d,]+\.?\d*)/);
          const price = pm ? parseFloat(pm[1].replace(/,/g, "")) : null;
          if (!price || price < 15 || price > 5000) continue;

          // Images - eBay uses image tags with id="icImg" or data-json
          const productImgs = [];
          const imr = /"maxImageUrl":"(https?:\/\/[^"]+\.jpe?g)"/gi;
          while ((m = imr.exec(phtml)) !== null) { productImgs.push(m[1]); }
          if (productImgs.length === 0) {
            const imr2 = /<img[^>]+id="icImg"[^>]+src=["']([^"']+)["']/i;
            const m2 = phtml.match(imr2);
            if (m2) productImgs.push(m2[1].replace(/s-l\d+\.jpg/, "s-l800.jpg"));
          }
          if (productImgs.length === 0) {
            const imgs = extractImgs(phtml, new URL(link));
            productImgs.push(...imgs.filter(i => i.includes("ebayimg") || i.includes("i.ebay")).slice(0, 4));
          }
          if (productImgs.length === 0) continue;

          // Description snippet
          let desc = "";
          const dm = phtml.match(/"itemDescription":"([^"]{50,300})"/);
          if (dm) desc = dm[1].replace(/\\n/g, " ").replace(/\\"/g, '"').replace(/<[^>]+>/g, "").trim();

          // Material/wood from title
          const woodMatch = title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive wood)/i);

          products.push({
            title, price,
            description: desc || `Premium chess product. ${title}`,
            category: s.category,
            images: productImgs.slice(0, 5),
            sourceUrl: link,
            sourceSite: "ebay.com",
            specifications: {
              material: woodMatch ? woodMatch[1] : undefined,
              woodType: woodMatch ? woodMatch[1] : "N/A",
            },
          });
          console.log(`  [eBay] + ${title.slice(0, 50)}... - $${price} (${productImgs.length} imgs)`);
        } catch (e) { console.log(`  [eBay] item err: ${e.message.slice(0, 60)}`); }
      }
    } catch (e) { console.log(`  [eBay] search err: ${e.message.slice(0, 60)}`); }
  }
  return products;
}

// --- Source: ChessBazaar with correct URLs ---
async function crawlChessBazaar2() {
  const products = [];
  const cats = [
    { url: "https://www.chessbazaar.com/buy-chess-set-online.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/buy-chess-pieces-online.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/buy-chess-board-online.html", category: "chess-sets" },
    { url: "https://www.chessbazaar.com/buy-chess-storage-box-online.html", category: "accessories" },
    { url: "https://www.chessbazaar.com/buy-chess-clock-online.html", category: "accessories" },
    { url: "https://www.chessbazaar.com/buy-backgammon-set-online.html", category: "strategy-games" },
  ];

  for (const c of cats) {
    try {
      console.log(`  [ChessBazaar] ${c.url}`);
      const res = await fetchPage(c.url, { "Referer": "https://www.chessbazaar.com/" });
      if (res.status !== 200) { console.log(`  [ChessBazaar] ${res.status}`); continue; }
      const html = res.body.toString();

      const links = new Set();
      const r = /href="(https?:\/\/www\.chessbazaar\.com\/[^"]+\.html)"/gi;
      let m;
      while ((m = r.exec(html)) !== null) {
        if (!m[1].includes("buy-") && !m[1].includes("online.html") && !m[1].endsWith(c.url.split("/").pop())) {
          links.add(m[1]);
        }
      }
      // Also try product page patterns
      const r2 = /data-product-url="([^"]+)"/gi;
      while ((m = r2.exec(html)) !== null) links.add(m[1]);

      console.log(`  [ChessBazaar] ${links.size} links`);

      for (const link of Array.from(links).slice(0, 5)) {
        try {
          await sleep(1000 + Math.random() * 1500);
          const pr = await fetchPage(link, { "Referer": c.url });
          if (pr.status !== 200) continue;
          const ph = pr.body.toString();

          const tm = ph.match(/<h1[^>]*>(.*?)<\/h1>/is) || ph.match(/<title>([^|<]+)/);
          const title = tm ? tm[1].replace(/<[^>]+>/g, "").trim() : "";
          if (!title || title.length < 5) continue;

          const pm = ph.match(/\$\s*([\d,]+\.?\d*)/);
          const price = pm ? parseFloat(pm[1].replace(/,/g, "")) : null;
          if (!price || price < 10) continue;

          const imgs = extractImgs(ph, new URL(link));
          const pImgs = imgs.filter(i => i.includes("chessbazaar") || i.includes("media/catalog")).slice(0, 5);
          if (pImgs.length === 0) continue;

          const dm = ph.match(/<div[^>]*class="[^"]*description[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
          const desc = dm ? dm[1].replace(/<[^>]+>/g, "").trim().slice(0, 300) : "";

          const woodM = title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather|olive)/i);

          products.push({
            title, price,
            description: desc || `Premium chess product from ChessBazaar. ${title}`,
            category: c.category,
            images: pImgs,
            sourceUrl: link,
            sourceSite: "chessbazaar.com",
            specifications: { material: woodM ? woodM[1] : undefined, woodType: woodM ? woodM[1] : "N/A" },
          });
          console.log(`  [ChessBazaar] + ${title.slice(0, 50)} - $${price}`);
        } catch (e) { console.log(`  [ChessBazaar] item err: ${e.message.slice(0, 50)}`); }
      }
    } catch (e) { console.log(`  [ChessBazaar] cat err: ${e.message.slice(0, 50)}`); }
  }
  return products;
}

// --- Source: House of Staunton ---
async function crawlHouseOfStaunton() {
  const products = [];
  const cats = [
    { url: "https://www.houseofstaunton.com/wooden-chess-sets/", category: "chess-sets" },
    { url: "https://www.houseofstaunton.com/luxury-chess-sets/", category: "chess-sets" },
    { url: "https://www.houseofstaunton.com/chess-pieces/", category: "chess-sets" },
    { url: "https://www.houseofstaunton.com/chess-clocks/", category: "accessories" },
    { url: "https://www.houseofstaunton.com/chess-storage/", category: "accessories" },
    { url: "https://www.houseofstaunton.com/backgammon-sets/", category: "strategy-games" },
  ];

  for (const c of cats) {
    try {
      console.log(`  [HoS] ${c.url}`);
      const res = await fetchPage(c.url);
      if (res.status !== 200) { console.log(`  [HoS] ${res.status}`); continue; }
      const html = res.body.toString();

      const links = new Set();
      const r = /href="(https?:\/\/www\.houseofstaunton\.com\/[^"]+\.html)"/gi;
      let m;
      while ((m = r.exec(html)) !== null) {
        if (!m[1].includes(c.url.split("/").pop().replace(".html", "")) && !m[1].match(/\/(wooden|luxury|chess-pieces|clocks|storage|backgammon)\//i)) {
          links.add(m[1]);
        }
      }
      console.log(`  [HoS] ${links.size} links`);

      for (const link of Array.from(links).slice(0, 5)) {
        try {
          await sleep(1000 + Math.random() * 1500);
          const pr = await fetchPage(link, { "Referer": c.url });
          if (pr.status !== 200) continue;
          const ph = pr.body.toString();

          const tm = ph.match(/<h1[^>]*>(.*?)<\/h1>/is) || ph.match(/<title>([^|<]+)/);
          const title = tm ? tm[1].replace(/<[^>]+>/g, "").trim() : "";
          if (!title || title.length < 5) continue;

          const pm = ph.match(/\$\s*([\d,]+\.?\d*)/);
          const price = pm ? parseFloat(pm[1].replace(/,/g, "")) : null;
          if (!price || price < 10) continue;

          const imgs = extractImgs(ph, new URL(link));
          const pImgs = imgs.filter(i => i.includes("houseofstaunton") || i.includes("product")).slice(0, 5);
          if (pImgs.length === 0) continue;

          const woodM = title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|marble|brass|leather)/i);

          products.push({
            title, price,
            description: `Premium chess product from House of Staunton. ${title}`,
            category: c.category,
            images: pImgs,
            sourceUrl: link,
            sourceSite: "houseofstaunton.com",
            specifications: { material: woodM ? woodM[1] : undefined, woodType: woodM ? woodM[1] : "N/A" },
          });
          console.log(`  [HoS] + ${title.slice(0, 50)} - $${price}`);
        } catch (e) { console.log(`  [HoS] item err: ${e.message.slice(0, 50)}`); }
      }
    } catch (e) { console.log(`  [HoS] cat err: ${e.message.slice(0, 50)}`); }
  }
  return products;
}

// --- Fallback data ---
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
  { category: "game-room", title: "Ambient Game Room Lamp", price: 129, woodType: "N/A", material: "Metal and Glass", tags: ["decor","lamp","ambient"] },
  { category: "game-room", title: "Leather Game Room Coaster Set", price: 35, woodType: "N/A", material: "Leather", tags: ["decor","coasters","leather"] },
  { category: "gifts", title: "Luxury Chess Gift Set — Complete Bundle", price: 299, woodType: "Walnut", material: "Walnut Chess Set + Storage + Care Kit", tags: ["gift","bundle","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Father's Day Chess Gift Bundle", price: 249, woodType: "Sheesham", material: "Sheesham Chess Set + Storage Box", tags: ["gift","fathers-day","bundle"], giftEligible: true },
  { category: "gifts", title: "Anniversary Luxury Chess Gift Set", price: 399, woodType: "Rosewood", material: "Rosewood Chess Set + Display Case", tags: ["gift","anniversary","luxury"], featured: true, giftEligible: true },
  { category: "gifts", title: "Retirement Chess Collector Gift", price: 449, woodType: "Ebony", material: "Ebony Chess Set + Storage Cabinet", tags: ["gift","retirement","collector"], giftEligible: true },
  { category: "gifts", title: "Christmas Chess Gift Set", price: 199, woodType: "Walnut", material: "Walnut Chess Set + Care Kit", tags: ["gift","christmas","bundle"], giftEligible: true },
  { category: "gifts", title: "Collector's Chess Gift Edition", price: 549, woodType: "Bud Rosewood", material: "Bud Rosewood Set + Display Dome", tags: ["gift","collector","premium"], featured: true, giftEligible: true },
  { category: "gifts", title: "Executive Chess Gift Set", price: 329, woodType: "Mahogany", material: "Mahogany Set + Leather Case", tags: ["gift","executive","luxury"], giftEligible: true },
  { category: "gifts", title: "Heritage Chess Gift Collection", price: 499, woodType: "Rosewood", material: "Rosewood Set + Display + Care", tags: ["gift","heritage","collection"], giftEligible: true },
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

async function dlImgs(tasks, bs = 15) {
  let ok = 0, fail = 0;
  for (let i = 0; i < tasks.length; i += bs) {
    const batch = tasks.slice(i, i + bs);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) { if (r.ok) ok++; else fail++; }
  }
  return { ok, fail };
}

async function run() {
  console.log("=== Real Crawler v2 ===\n");
  console.log("Phase 1: Crawling eBay + chess stores...\n");

  const [ebay, chessBazaar, hos] = await Promise.allSettled([crawlEbay(), crawlChessBazaar2(), crawlHouseOfStaunton()]);

  let scraped = [];
  const sources = { eBay: ebay, ChessBazaar: chessBazaar, HouseOfStaunton: hos };
  for (const [name, r] of Object.entries(sources)) {
    if (r.status === "fulfilled" && r.value.length > 0) {
      console.log(`\n[${name}] ${r.value.length} products`);
      scraped.push(...r.value);
    } else {
      console.log(`\n[${name}] no results`);
    }
  }
  console.log(`\nTotal scraped: ${scraped.length}`);

  // Deduplicate by title
  const seen = new Set();
  scraped = scraped.filter(p => {
    const key = p.title.toLowerCase().slice(0, 40);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`After dedup: ${scraped.length}`);

  // Generate fallback
  console.log("\nPhase 2: Fallback products...\n");
  const catCounts = {};
  for (const p of scraped) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  const fallback = [];
  let fbc = {};
  for (const fp of FALLBACK) {
    const cur = catCounts[fp.category] || 0;
    const need = { "chess-sets": 18, "accessories": 15, "display": 10, "strategy-games": 10, "game-room": 10, "gifts": 8 }[fp.category] || 8;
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
  console.log(`Fallback: ${fallback.length}`);

  // Assign IDs to scraped
  let sc = {};
  for (const p of scraped) {
    const prefix = p.category.split("-").map(w => w[0].toUpperCase()).join("");
    if (!sc[p.category]) sc[p.category] = 0;
    sc[p.category]++;
    p.id = `RB-${prefix}-S${String(sc[p.category]).padStart(3, "0")}`;
    p.slug = slugify(p.title);
    if (!p.tags) p.tags = [p.category];
    if (!p.specifications) p.specifications = {};
    if (!p.description) p.description = `Premium product from ${p.sourceSite}. ${p.title}`;
    p.rating = Math.round((4.3 + Math.random() * 0.6) * 10) / 10;
    p.reviewCount = Math.floor(Math.random() * 60) + 3;
    p.featured = sc[p.category] <= 2;
    p.giftEligible = p.category === "gifts" || p.price > 150;
    p.compareAtPrice = p.price > 200 ? Math.round(p.price * 1.2) : undefined;
    p._isFallback = false;
  }

  const all = [...scraped, ...fallback];
  console.log(`\nTotal: ${all.length} (scraped: ${scraped.length}, fallback: ${fallback.length})`);

  // Download images
  console.log("\nPhase 3: Downloading images...\n");

  // Scraped images
  const sTasks = [];
  for (const p of all) {
    if (p._isFallback) continue;
    for (let i = 0; i < Math.min(4, p.images.length); i++) {
      const url = p.images[i];
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG_DIR, fn);
      const lp = `/images/products/${fn}`;
      const idx = i;
      sTasks.push(async () => {
        const ok = await downloadImage(url, fp, p.sourceUrl);
        if (ok) p.images[idx] = lp;
        return { ok };
      });
    }
  }
  console.log(`Scraped image tasks: ${sTasks.length}`);
  const sRes = await dlImgs(sTasks, 12);
  console.log(`Scraped: ${sRes.ok} ok, ${sRes.fail} fail`);

  // Fallback images
  const fTasks = [];
  for (const p of all) {
    if (!p._isFallback) continue;
    const pk = p.category.includes("chess") ? "chess" : p.category === "accessories" ? "accessories" : p.category === "display" ? "display" : p.category === "strategy-games" ? "strategy" : p.category === "game-room" ? "gameroom" : "gifts";
    const pool = UNSPLASH[pk] || UNSPLASH.chess;
    if (!fbc._img) fbc._img = 0;
    fbc._img++;
    for (let i = 0; i < 3; i++) {
      const imgId = pool[(fbc._img + i) % pool.length];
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
  const fRes = await dlImgs(fTasks, 20);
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
