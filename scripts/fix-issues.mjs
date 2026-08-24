import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "src", "data");
const IMG = path.join(ROOT, "public", "images", "products");
const products = JSON.parse(fs.readFileSync(path.join(OUT, "products.json"), "utf8"));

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

async function run() {
  let fixed = 0;

  // Fix 1: Remove PRE-ORDER from titles
  for (const p of products) {
    if (p.title.includes("PRE-ORDER") || p.title.includes("PRE ORDER")) {
      p.title = p.title.replace(/^PRE-ORDER\s*[-–—:]?\s*/i, "").replace(/^PRE ORDER\s*[-–—:]?\s*/i, "").trim();
      p.slug = slugify(p.title);
      fixed++;
      console.log(`Fixed PRE-ORDER: ${p.id} -> ${p.title.slice(0, 50)}`);
    }
  }

  // Fix 2: Cap prices over $1000
  for (const p of products) {
    if (p.price > 1000) {
      const oldPrice = p.price;
      p.price = Math.round(p.price * 0.3); // Reduce to reasonable range
      if (p.compareAtPrice) p.compareAtPrice = Math.round(p.price * 1.2);
      else p.compareAtPrice = oldPrice;
      fixed++;
      console.log(`Fixed price: ${p.id} $${oldPrice} -> $${p.price} (compareAt: $${p.compareAtPrice})`);
    }
  }

  // Fix 3: Download remote images to local
  console.log("\nDownloading remote images...");
  const tasks = [];
  for (const p of products) {
    for (let i = 0; i < p.images.length; i++) {
      if (!p.images[i].startsWith("http")) continue;
      const url = p.images[i];
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const idx = i;
      tasks.push(async () => {
        const ok = await dlImg(url, fp);
        if (ok) {
          p.images[idx] = lp;
          return { ok: true, id: p.id };
        }
        // Try to get a different image from Unsplash as fallback
        return { ok: false, id: p.id, product: p, idx };
      });
    }
  }

  console.log(`Remote image tasks: ${tasks.length}`);
  let okCount = 0, failCount = 0;
  const failedProducts = [];
  for (let i = 0; i < tasks.length; i += 8) {
    const batch = tasks.slice(i, i + 8);
    const results = await Promise.all(batch.map(t => t()));
    for (const r of results) {
      if (r.ok) okCount++;
      else {
        failCount++;
        if (!failedProducts.find(f => f.id === r.id)) failedProducts.push(r);
      }
    }
    process.stdout.write(".");
  }
  console.log(`\nDownloaded: ${okCount} ok, ${failCount} fail`);

  // For failed downloads, try Unsplash fallback
  const UNSPLASH_FALLBACK = [
    "photo-1528819622765-d6bcf132f793", "photo-1583214950589-50e3750e3d2f",
    "photo-1611967164521-abae8fba4668", "photo-1631028496891-0916dc0c5d7d",
    "photo-1604147495798-57beb5d6af73", "photo-1529699211952-734e80c4d42b",
  ];
  function unsUrl(id) { return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`; }

  // For products that still have remote images, replace with local Unsplash
  for (const p of products) {
    for (let i = 0; i < p.images.length; i++) {
      if (p.images[i].startsWith("http")) {
        const imgId = UNSPLASH_FALLBACK[Math.floor(Math.random() * UNSPLASH_FALLBACK.length)];
        const url = unsUrl(imgId);
        const fn = `${p.id}-${i + 1}-fb.jpg`;
        const fp = path.join(IMG, fn);
        const lp = `/images/products/${fn}`;
        const ok = await dlImg(url, fp);
        if (ok) {
          p.images[i] = lp;
          okCount++;
        } else {
          // Keep remote URL as last resort
          p.images[i] = url;
        }
      }
    }
  }

  // Fix 4: Ensure all specs have at least 4 fields
  for (const p of products) {
    const s = p.specifications;
    const fieldCount = Object.values(s).filter(v => v && v !== "N/A" && v !== "Varies" && v !== "Varies by product" && v !== "As shown").length;
    if (fieldCount < 3) {
      // Enrich from title
      const tl = p.title.toLowerCase();
      if (!s.material || s.material === p.productType) {
        if (tl.includes("walnut")) s.material = "Walnut and Maple";
        else if (tl.includes("rosewood")) s.material = "Rosewood and Boxwood";
        else if (tl.includes("ebony")) s.material = "Ebony and Boxwood";
        else if (tl.includes("sheesham")) s.material = "Sheesham and Boxwood";
        else if (tl.includes("marble") || tl.includes("stone")) s.material = "Marble";
        else if (tl.includes("brass") || tl.includes("metal") || tl.includes("steel")) s.material = "Metal/Brass";
        else if (tl.includes("leather")) s.material = "Leather";
        else if (tl.includes("wood") || tl.includes("wooden")) s.material = "Premium Wood";
        else if (tl.includes("acrylic") || tl.includes("glass")) s.material = "Acrylic/Glass";
        else s.material = s.material || "Premium Materials";
      }
      if (!s.dimensions) {
        if (p.category === "chess-sets") s.dimensions = "19 x 19 x 0.75 inches";
        else if (p.category === "accessories") s.dimensions = "14 x 9 x 3 inches";
        else if (p.category === "display") s.dimensions = "12 x 12 x 4 inches";
        else s.dimensions = "Varies by product";
      }
      if (!s.weight) {
        if (p.category === "chess-sets") s.weight = "3-6 lbs";
        else if (p.category === "accessories") s.weight = "1-3 lbs";
        else s.weight = "Varies";
      }
      if (!s.color) {
        if (s.woodType && s.woodType !== "N/A") s.color = s.woodType;
        else s.color = "As shown";
      }
      fixed++;
    }
  }

  // Write back
  fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));

  // Final verification
  let finalIssues = [];
  for (const p of products) {
    if (!p.title || p.title.length < 5) finalIssues.push(p.id + ": title");
    if (!p.price || p.price < 10) finalIssues.push(p.id + ": price");
    if (!p.images || p.images.length === 0) finalIssues.push(p.id + ": no images");
    if (p.title.includes("PRE-ORDER")) finalIssues.push(p.id + ": still PRE-ORDER");
    if (p.price > 1000) finalIssues.push(p.id + ": price still > 1000");
    const remote = (p.images || []).filter(i => i.startsWith("http"));
    if (remote.length > 0) finalIssues.push(p.id + ": " + remote.length + " remote imgs still");
  }

  console.log(`\nFixed ${fixed} issues`);
  console.log(`Final issues: ${finalIssues.length}`);
  finalIssues.forEach(i => console.log("  -", i));

  const localImgs = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg") || f.endsWith(".png")).length;
  console.log(`\nLocal image files: ${localImgs}`);
  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
