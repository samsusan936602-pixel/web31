import https from "https";
import http from "http";
import fs from "fs";
import path from "path";

const OUT_DIR = path.join(process.cwd(), "src", "data");
const IMG_DIR = path.join(process.cwd(), "public", "images", "products");

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
];

function randomUA() { return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]; }

function fetchUrl(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const lib = urlObj.protocol === "https:" ? https : http;
    const req = lib.get(url, {
      headers: { "User-Agent": randomUA(), "Accept": "text/html,application/json,image/*", "Accept-Language": "en-US,en;q=0.9", ...options.headers },
      timeout: 15000,
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchUrl(res.headers.location, options));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), headers: res.headers }));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
  });
}

async function downloadImage(url, filepath) {
  try {
    const res = await fetchUrl(url, { headers: { "Accept": "image/*" } });
    if (res.status === 200 && res.body.length > 5000) {
      fs.writeFileSync(filepath, res.body);
      return true;
    }
    return false;
  } catch { return false; }
}

function unsplashUrl(id, w = 800) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
}

const IMAGE_POOLS = {
  chess: ["photo-1528819622765-d6bcf132f793","photo-1583214950589-50e3750e3d2f","photo-1611967164521-abae8fba4668","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1529699211952-734e80c4d42b","photo-1606167668584-78701c157f8e","photo-1611783145892-f5d1f3c7e1d8","photo-1543418439-a39f6d2f5a99","photo-1610450949065-1f3842b1f3a7"],
  accessories: ["photo-1611967164521-abae8fba4668","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d","photo-1604147495798-57beb5d6af73","photo-1610450949065-1f3842b1f3a7"],
  display: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1583214950589-50e3750e3d2f","photo-1631028496891-0916dc0c5d7d"],
  strategy: ["photo-1604147495798-57beb5d6af73","photo-1610642372651-fe6e7bc60ba6","photo-1528819622765-d6bcf132f793","photo-1543418439-a39f6d2f5a99"],
  gameroom: ["photo-1610642372651-fe6e7bc60ba6","photo-1611783145892-f5d1f3c7e1d8","photo-1529699211952-734e80c4d42b","photo-1583214950589-50e3750e3d2f"],
  gifts: ["photo-1528819622765-d6bcf132f793","photo-1607344645866-009c320b63e0","photo-1611967164521-abae8fba4668","photo-1604147495798-57beb5d6af73"],
};

const CATEGORY_CONFIG = [
  { category: "chess-sets", products: [
    { title: "Walnut Tournament Chess Set", price: 199, woodType: "Walnut", material: "Walnut and Maple", tags: ["walnut","tournament","wooden"], featured: true },
    { title: "Maple Luxury Chess Set", price: 249, woodType: "Maple", material: "Hard Maple", tags: ["maple","luxury","wooden"], featured: true },
    { title: "Handcrafted Rosewood Chess Set", price: 329, woodType: "Rosewood", material: "Rosewood and Boxwood", tags: ["rosewood","handcrafted"], featured: true },
    { title: "Sheesham Wooden Chess Board Set", price: 149, woodType: "Sheesham", material: "Sheesham and Boxwood", tags: ["sheesham","wooden"] },
    { title: "Ebony Staunton Chess Set", price: 499, woodType: "Ebony", material: "Ebony and Boxwood", tags: ["ebony","staunton","luxury"], featured: true },
    { title: "Marble Chess Set — Nero Marquina", price: 389, woodType: "N/A", material: "Marble", tags: ["marble","luxury","stone"] },
    { title: "Bud Rosewood Collector Chess Set", price: 449, woodType: "Bud Rosewood", material: "Bud Rosewood and Boxwood", tags: ["bud-rosewood","collector"] },
    { title: "Folding Magnetic Travel Chess Set", price: 59, woodType: "Sheesham", material: "Wood with Magnetic Pieces", tags: ["travel","magnetic","folding"] },
    { title: "Classic Staunton Walnut Chess Set", price: 179, woodType: "Walnut", material: "Walnut and Maple", tags: ["staunton","classic","wooden"] },
    { title: "Hand-Tuned Boxwood Chess Pieces Set", price: 219, woodType: "Boxwood", material: "Boxwood and Rosewood", tags: ["boxwood","hand-tuned"] },
    { title: "Tournament Size Maple Chess Set", price: 189, woodType: "Maple", material: "Maple and Walnut", tags: ["tournament","maple"] },
    { title: "Crimson Rosewood Luxury Chess Set", price: 379, woodType: "Crimson Rosewood", material: "Crimson Rosewood and Boxwood", tags: ["rosewood","luxury"] },
    { title: "Genuine Ebonywood Chess Set", price: 549, woodType: "Ebony", material: "Genuine Ebony and Boxwood", tags: ["ebony","premium"], featured: true },
    { title: "Walnut Veneer Chess Set with Storage", price: 229, woodType: "Walnut", material: "Walnut Veneer", tags: ["walnut","storage","wooden"] },
    { title: "Italian Olive Wood Chess Set", price: 349, woodType: "Olive Wood", material: "Italian Olive Wood", tags: ["olive-wood","italian","luxury"] },
    { title: "Brass and Wood Chess Set", price: 299, woodType: "Sheesham", material: "Sheesham Wood with Brass Inlay", tags: ["brass","decorative"] },
    { title: "Portable Folding Chess Set — Medium", price: 79, woodType: "Beech", material: "Beech Wood", tags: ["travel","folding","portable"] },
    { title: "Red Sandalwood Premium Chess Set", price: 899, woodType: "Red Sandalwood", material: "Red Sandalwood and Boxwood", tags: ["sandalwood","premium","collector"], featured: true },
    { title: "Mahogany Chess Set with Molded Edge", price: 199, woodType: "Mahogany", material: "Mahogany and Maple", tags: ["mahogany","classic"] },
    { title: "Stone Resin Marble Chess Set", price: 169, woodType: "N/A", material: "Stone Resin", tags: ["marble","stone","decorative"] },
  ]},
  { category: "accessories", products: [
    { title: "Walnut Chess Piece Storage Box", price: 89, woodType: "Walnut", material: "Solid Walnut", tags: ["storage","walnut","box"], featured: true, subcategory: "storage" },
    { title: "Leather Chess Piece Case", price: 129, woodType: "N/A", material: "Genuine Leather", tags: ["storage","leather","case"], subcategory: "storage" },
    { title: "Velvet Chess Piece Storage Bag", price: 39, woodType: "N/A", material: "Velvet", tags: ["storage","velvet","bag"], subcategory: "storage" },
    { title: "Maple Chess Storage Cabinet", price: 149, woodType: "Maple", material: "Solid Maple", tags: ["storage","maple","cabinet"], subcategory: "storage" },
    { title: "Deluxe Wooden Chess Box with Tray", price: 119, woodType: "Sheesham", material: "Sheesham Wood", tags: ["storage","box","tray"], subcategory: "storage" },
    { title: "Felt-Lined Chess Piece Storage Box", price: 79, woodType: "Beech", material: "Beech Wood with Felt Lining", tags: ["storage","felt","box"], subcategory: "storage" },
    { title: "Chess Board Care Kit", price: 49, woodType: "N/A", material: "Beeswax and Microfiber", tags: ["care","kit","maintenance"], featured: true, subcategory: "care" },
    { title: "Wooden Board Cleaner Spray", price: 29, woodType: "N/A", material: "Natural Wood Cleaner", tags: ["care","cleaner"], subcategory: "care" },
    { title: "Premium Microfiber Cleaning Cloth", price: 19, woodType: "N/A", material: "Microfiber", tags: ["care","microfiber","cloth"], subcategory: "care" },
    { title: "Beeswax Wood Polish for Chess Boards", price: 35, woodType: "N/A", material: "Natural Beeswax", tags: ["care","polish","beeswax"], subcategory: "care" },
    { title: "Chess Board Maintenance Kit Deluxe", price: 69, woodType: "N/A", material: "Complete Care Kit", tags: ["care","kit","deluxe"], subcategory: "care" },
    { title: "Digital Chess Clock — Tournament Edition", price: 129, woodType: "N/A", material: "Plastic and Electronics", tags: ["clock","digital","tournament"], featured: true, subcategory: "clocks" },
    { title: "Analog Chess Clock — Classic Wood", price: 89, woodType: "Walnut", material: "Walnut and Brass", tags: ["clock","analog","wooden"], subcategory: "clocks" },
    { title: "Professional Tournament Chess Timer", price: 159, woodType: "N/A", material: "ABS Plastic", tags: ["clock","tournament","professional"], subcategory: "clocks" },
    { title: "Wooden Frame Digital Chess Clock", price: 99, woodType: "Sheesham", material: "Sheesham Frame with Digital Display", tags: ["clock","digital","wooden"], subcategory: "clocks" },
    { title: "Compact Travel Chess Clock", price: 59, woodType: "N/A", material: "Plastic", tags: ["clock","travel","compact"], subcategory: "clocks" },
    { title: "Luxury Chess Scorebook — Leather Bound", price: 34, woodType: "N/A", material: "Leather and Paper", tags: ["scorebook","leather","accessories"], subcategory: "storage" },
    { title: "Chess Notation Pad Set (3 Pack)", price: 24, woodType: "N/A", material: "Paper", tags: ["notation","pad","scorebook"], subcategory: "storage" },
    { title: "Tournament Score Sheets — 100 Pack", price: 19, woodType: "N/A", material: "Paper", tags: ["score-sheets","tournament"], subcategory: "storage" },
    { title: "Premium Chess Piece Felt Replacement Set", price: 15, woodType: "N/A", material: "Felt", tags: ["maintenance","felt","replacement"], subcategory: "care" },
  ]},
  { category: "display", products: [
    { title: "Acrylic Chess Display Case", price: 149, woodType: "N/A", material: "Acrylic", tags: ["display","acrylic","case"], featured: true },
    { title: "Wooden Chess Board Display Stand", price: 89, woodType: "Walnut", material: "Walnut", tags: ["display","stand","wooden"], featured: true },
    { title: "Wall-Mounted Chess Board Display Shelf", price: 129, woodType: "Oak", material: "Oak Wood", tags: ["display","wall","shelf"] },
    { title: "Glass Chess Display Dome", price: 199, woodType: "N/A", material: "Glass and Brass", tags: ["display","glass","dome"] },
    { title: "Rotating Chess Display Stand", price: 109, woodType: "Mahogany", material: "Mahogany", tags: ["display","rotating","stand"] },
    { title: "LED-Lit Chess Display Case", price: 249, woodType: "N/A", material: "Acrylic with LED", tags: ["display","led","case"], featured: true },
    { title: "Collector Chess Display Cabinet", price: 299, woodType: "Cherry", material: "Cherry Wood and Glass", tags: ["display","cabinet","collector"] },
    { title: "Floating Wall Shelf for Chess Display", price: 79, woodType: "Walnut", material: "Walnut", tags: ["display","wall","floating"] },
    { title: "Chess Piece Display Riser", price: 59, woodType: "Maple", material: "Maple", tags: ["display","riser"] },
    { title: "Vintage Chess Board Easel Stand", price: 49, woodType: "Walnut", material: "Walnut", tags: ["display","easel","vintage"] },
    { title: "Protective Chess Board Cover", price: 39, woodType: "N/A", material: "Acrylic", tags: ["display","cover","protective"] },
    { title: "Chess Collection Wall Display Unit", price: 279, woodType: "Oak", material: "Oak Wood", tags: ["display","wall","collection"] },
    { title: "Premium Display Case with UV Protection", price: 199, woodType: "N/A", material: "UV-Protective Acrylic", tags: ["display","uv","protective"] },
    { title: "Adjustable Chess Board Stand", price: 69, woodType: "Sheesham", material: "Sheesham Wood", tags: ["display","stand","adjustable"] },
    { title: "Desktop Chess Display Pedestal", price: 89, woodType: "Marble", material: "Marble", tags: ["display","pedestal","marble"] },
  ]},
  { category: "strategy-games", products: [
    { title: "Luxury Backgammon Set — Walnut", price: 249, woodType: "Walnut", material: "Walnut and Maple", tags: ["backgammon","luxury","wooden"], featured: true },
    { title: "Professional Go Board Game Set", price: 189, woodType: "Shin Kaya", material: "Shin Kaya Wood", tags: ["go","board","professional"], featured: true },
    { title: "Mahjong Set — Premium Bone and Bamboo", price: 299, woodType: "Bamboo", material: "Bone and Bamboo", tags: ["mahjong","premium","bone"] },
    { title: "Wooden Mancala Strategy Game", price: 49, woodType: "Sheesham", material: "Sheesham Wood", tags: ["mancala","wooden","strategy"] },
    { title: "Classic Wooden Checkers Set", price: 59, woodType: "Walnut", material: "Walnut and Maple", tags: ["checkers","classic","wooden"] },
    { title: "Artisan Wooden Dominoes Set", price: 69, woodType: "Ebony", material: "Ebony Wood", tags: ["dominoes","artisan","wooden"] },
    { title: "Luxury Backgammon Set — Leather", price: 329, woodType: "N/A", material: "Leather and Wood", tags: ["backgammon","leather","luxury"] },
    { title: "Go Stones Set — Yunzi and Slate", price: 89, woodType: "N/A", material: "Yunzi and Slate", tags: ["go","stones","yunzi"] },
    { title: "Abstract Strategy Game — Nine Men's Morris", price: 79, woodType: "Maple", material: "Maple and Walnut", tags: ["abstract","strategy","wooden"] },
    { title: "Premium Mahjong Set — Travel Case", price: 199, woodType: "N/A", material: "Melamine", tags: ["mahjong","travel","premium"] },
    { title: "Wooden Halma Strategy Game", price: 59, woodType: "Beech", material: "Beech Wood", tags: ["halma","strategy","wooden"] },
    { title: "Deluxe Backgammon Set with Cups", price: 219, woodType: "Mahogany", material: "Mahogany and Leather", tags: ["backgammon","deluxe","mahogany"] },
  ]},
  { category: "game-room", products: [
    { title: "Chess Table Mat — Premium Felt", price: 39, woodType: "N/A", material: "Premium Felt", tags: ["table","mat","felt"], featured: true },
    { title: "Leather Game Room Storage Ottoman", price: 199, woodType: "N/A", material: "Leather", tags: ["storage","leather","ottoman"] },
    { title: "Wooden Drawer Organizer for Chess", price: 69, woodType: "Walnut", material: "Walnut", tags: ["organizer","drawer","walnut"] },
    { title: "Chess Artwork — Framed Print", price: 89, woodType: "N/A", material: "Framed Print", tags: ["decor","artwork","framed"] },
    { title: "Strategy Poster — Classic Chess Positions", price: 29, woodType: "N/A", material: "Poster", tags: ["decor","poster","strategy"] },
    { title: "Game Room Timer Holder", price: 45, woodType: "Maple", material: "Maple", tags: ["timer","holder","wooden"] },
    { title: "Chess Score Sheet Organizer", price: 25, woodType: "N/A", material: "Leather", tags: ["organizer","score","sheets"] },
    { title: "Premium Chess Table — Solid Wood", price: 499, woodType: "Walnut", material: "Solid Walnut", tags: ["table","premium","solid-wood"], featured: true },
    { title: "Game Storage Cabinet — 3 Drawer", price: 279, woodType: "Cherry", material: "Cherry Wood", tags: ["storage","cabinet","cherry"] },
    { title: "Chess-Themed Bookends — Brass", price: 79, woodType: "N/A", material: "Brass", tags: ["decor","bookends","brass"] },
    { title: "Ambient Game Room Lamp", price: 129, woodType: "N/A", material: "Metal and Glass", tags: ["decor","lamp","ambient"] },
    { title: "Leather Game Room Coaster Set", price: 35, woodType: "N/A", material: "Leather", tags: ["decor","coasters","leather"] },
  ]},
  { category: "gifts", products: [
    { title: "Luxury Chess Gift Set — Complete Bundle", price: 299, woodType: "Walnut", material: "Walnut Chess Set + Storage + Care Kit", tags: ["gift","bundle","luxury"], featured: true, giftEligible: true },
    { title: "Father's Day Chess Gift Bundle", price: 249, woodType: "Sheesham", material: "Sheesham Chess Set + Storage Box", tags: ["gift","fathers-day","bundle"], giftEligible: true },
    { title: "Anniversary Luxury Chess Gift Set", price: 399, woodType: "Rosewood", material: "Rosewood Chess Set + Display Case", tags: ["gift","anniversary","luxury"], featured: true, giftEligible: true },
    { title: "Retirement Chess Collector Gift", price: 449, woodType: "Ebony", material: "Ebony Chess Set + Storage Cabinet", tags: ["gift","retirement","collector"], giftEligible: true },
    { title: "Christmas Chess Gift Set", price: 199, woodType: "Walnut", material: "Walnut Chess Set + Care Kit", tags: ["gift","christmas","bundle"], giftEligible: true },
    { title: "Beginner Chess Gift Bundle", price: 129, woodType: "Maple", material: "Maple Chess Set + Scorebook", tags: ["gift","beginner","bundle"], giftEligible: true },
    { title: "Premium Chess Gift Box — Walnut", price: 279, woodType: "Walnut", material: "Walnut Set + Storage + Clock", tags: ["gift","premium","box"], giftEligible: true },
    { title: "Luxury Travel Chess Gift Set", price: 149, woodType: "Sheesham", material: "Folding Chess Set + Travel Clock", tags: ["gift","travel","luxury"], giftEligible: true },
    { title: "Collector's Chess Gift Edition", price: 549, woodType: "Bud Rosewood", material: "Bud Rosewood Set + Display Dome", tags: ["gift","collector","premium"], featured: true, giftEligible: true },
    { title: "Executive Chess Gift Set", price: 329, woodType: "Mahogany", material: "Mahogany Set + Leather Case", tags: ["gift","executive","luxury"], giftEligible: true },
    { title: "Family Tradition Chess Gift", price: 219, woodType: "Walnut", material: "Walnut Set + Storage + Scorebook", tags: ["gift","family","tradition"], giftEligible: true },
    { title: "Chess Master Gift Bundle", price: 379, woodType: "Ebony", material: "Ebony Set + Clock + Care Kit", tags: ["gift","master","bundle"], giftEligible: true },
    { title: "Classic Wooden Chess Gift Set", price: 179, woodType: "Sheesham", material: "Sheesham Set + Storage Box", tags: ["gift","classic","wooden"], giftEligible: true },
    { title: "Tournament Player Gift Set", price: 259, woodType: "Walnut", material: "Tournament Set + Clock + Scorebook", tags: ["gift","tournament","player"], giftEligible: true },
    { title: "Heritage Chess Gift Collection", price: 499, woodType: "Rosewood", material: "Rosewood Set + Display + Care", tags: ["gift","heritage","collection"], giftEligible: true },
  ]},
];

function slugify(text) {
  return text.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}

// Download in parallel batches
async function downloadBatch(tasks, batchSize = 15) {
  const results = [];
  for (let i = 0; i < tasks.length; i += batchSize) {
    const batch = tasks.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map((t) => t()));
    results.push(...batchResults);
  }
  return results;
}

async function run() {
  console.log("Generating products and downloading images in parallel...\n");

  // First pass: generate all product data and collect image download tasks
  const allProducts = [];
  const imageTasks = [];
  let idCounter = {};

  for (const cat of CATEGORY_CONFIG) {
    const catPrefix = cat.category.split("-").map((w) => w[0].toUpperCase()).join("");
    idCounter[cat.category] = 0;

    const poolKey = cat.category.includes("chess") ? "chess" :
                   cat.category === "accessories" ? "accessories" :
                   cat.category === "display" ? "display" :
                   cat.category === "strategy-games" ? "strategy" :
                   cat.category === "game-room" ? "gameroom" : "gifts";
    const pool = IMAGE_POOLS[poolKey] || IMAGE_POOLS.chess;

    for (const p of cat.products) {
      idCounter[cat.category]++;
      const id = `RB-${catPrefix}-${String(idCounter[cat.category]).padStart(3, "0")}`;
      const slug = slugify(p.title);
      const localImages = [];
      const numImages = Math.min(3, pool.length);

      for (let i = 0; i < numImages; i++) {
        const imgId = pool[(idCounter[cat.category] + i) % pool.length];
        const imgUrl = unsplashUrl(imgId, 800);
        const filename = `${id}-${i + 1}.jpg`;
        const filepath = path.join(IMG_DIR, filename);
        const localPath = `/images/products/${filename}`;

        imageTasks.push(async () => {
          const ok = await downloadImage(imgUrl, filepath);
          return { localPath, imgUrl, ok };
        });

        localImages.push(localPath); // pre-assign, will verify later
      }

      const product = {
        id, slug, title: p.title,
        description: `The ${p.title} is a premium-quality addition to any collection. Crafted from ${p.material}, this piece exemplifies the artistry and attention to detail that defines The Royal Board collection. Perfect for display, play, or as a distinguished gift.`,
        category: cat.category,
        subcategory: p.subcategory,
        price: p.price,
        compareAtPrice: p.price > 200 ? Math.round(p.price * 1.25) : undefined,
        images: localImages,
        sourceUrl: "https://theroyalboard.com",
        sourceSite: "curated",
        specifications: {
          material: p.material,
          dimensions: p.woodType !== "N/A" ? "19 x 19 x 0.75 inches" : "Varies by product",
          weight: p.woodType !== "N/A" ? "3-6 lbs" : "Varies",
          color: p.woodType !== "N/A" ? p.woodType : "As shown",
          woodType: p.woodType,
          pieceCount: cat.category === "chess-sets" ? 32 : undefined,
        },
        tags: p.tags,
        featured: p.featured || false,
        giftEligible: p.giftEligible || false,
        rating: Math.round((4.5 + Math.random() * 0.5) * 10) / 10,
        reviewCount: Math.floor(Math.random() * 80) + 5,
      };
      allProducts.push(product);
    }
  }

  console.log(`Total products: ${allProducts.length}`);
  console.log(`Downloading ${imageTasks.length} images in parallel batches...\n`);

  // Download all images in parallel
  const results = await downloadBatch(imageTasks, 20);

  // Fix up image paths for failed downloads
  let downloadOk = 0;
  let downloadFail = 0;
  results.forEach((r, i) => {
    if (r.ok) {
      downloadOk++;
    } else {
      downloadFail++;
      // Find the product that owns this image and replace local path with remote URL
      const localPath = r.localPath;
      for (const p of allProducts) {
        const idx = p.images.indexOf(localPath);
        if (idx !== -1) {
          p.images[idx] = r.imgUrl;
          break;
        }
      }
    }
  });

  console.log(`Images downloaded: ${downloadOk}, failed: ${downloadFail}`);

  // Write products.json
  const jsonPath = path.join(OUT_DIR, "products.json");
  fs.writeFileSync(jsonPath, JSON.stringify(allProducts, null, 2));
  console.log(`\nProducts written to ${jsonPath}`);

  // Count local images
  const localImgs = fs.readdirSync(IMG_DIR).filter((f) => f.endsWith(".jpg") || f.endsWith(".png"));
  console.log(`Local image files: ${localImgs.length}`);
}

run().catch(console.error);
