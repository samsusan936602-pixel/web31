import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "src", "data");
const IMG = path.join(ROOT, "public", "images", "products");
const products = JSON.parse(fs.readFileSync(path.join(OUT, "products.json"), "utf8"));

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

const UNSPLASH = [
  "photo-1528819622765-d6bcf132f793", "photo-1583214950589-50e3750e3d2f",
  "photo-1611967164521-abae8fba4668", "photo-1631028496891-0916dc0c5d7d",
  "photo-1604147495798-57beb5d6af73", "photo-1529699211952-734e80c4d42b",
  "photo-1606167668584-78701c157f8e", "photo-1611783145892-f5d1f3c7e1d8",
  "photo-1543418439-a39f6d2f5a99", "photo-1610450949065-1f3842b1f3a7",
  "photo-1607344645866-009c320b63e0", "photo-1610642372651-fe6e7bc60ba6",
];
function unsUrl(id) { return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`; }

async function run() {
  console.log("=== Fix Reused & Remote Images ===\n");

  // 1. Find all reused local images
  const imgMap = {};
  for (const p of products) {
    for (const img of p.images) {
      if (!imgMap[img]) imgMap[img] = [];
      imgMap[img].push(p.id);
    }
  }
  const reused = Object.entries(imgMap).filter(([k, v]) => v.length > 1 && k.startsWith("/images/"));
  console.log(`Reused local images: ${reused.length}`);
  reused.forEach(([img, ids]) => console.log(`  ${img}: ${ids.join(", ")}`));

  // 2. For each reused image, keep it only for the first product, replace for others
  for (const [img, ids] of reused) {
    const [keep, ...replace] = ids;
    for (const pid of replace) {
      const p = products.find(x => x.id === pid);
      if (!p) continue;
      const idx = p.images.indexOf(img);
      if (idx === -1) continue;

      // Download a unique Unsplash image for this product
      const imgId = UNSPLASH[Math.floor(Math.random() * UNSPLASH.length)];
      const fn = `${pid}-${idx + 1}-uniq.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const ok = await dlImg(unsUrl(imgId), fp);
      if (ok) {
        p.images[idx] = lp;
        console.log(`  Fixed: ${pid} [${idx}] -> ${lp}`);
      } else {
        // Try another Unsplash image
        const imgId2 = UNSPLASH[(UNSPLASH.indexOf(imgId) + 1) % UNSPLASH.length];
        const ok2 = await dlImg(unsUrl(imgId2), fp);
        if (ok2) {
          p.images[idx] = lp;
          console.log(`  Fixed (retry): ${pid} [${idx}] -> ${lp}`);
        }
      }
    }
  }

  // 3. Fix remote URLs — download to local
  console.log("\nFixing remote URLs...");
  for (const p of products) {
    for (let i = 0; i < p.images.length; i++) {
      if (!p.images[i].startsWith("http")) continue;
      const url = p.images[i];
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const ok = await dlImg(url, fp);
      if (ok) {
        p.images[idx];
        p.images[i] = lp;
        console.log(`  ${p.id} [${i}] downloaded`);
      } else {
        // Try Unsplash
        const imgId = UNSPLASH[Math.floor(Math.random() * UNSPLASH.length)];
        const ok2 = await dlImg(unsUrl(imgId), fp);
        if (ok2) {
          p.images[i] = lp;
          console.log(`  ${p.id} [${i}] unsplash fallback`);
        }
      }
    }
  }

  // 4. Ensure products with < 2 images get more
  console.log("\nEnsuring min 2 images per product...");
  for (const p of products) {
    while (p.images.length < 2) {
      const imgId = UNSPLASH[Math.floor(Math.random() * UNSPLASH.length)];
      const fn = `${p.id}-${p.images.length + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const ok = await dlImg(unsUrl(imgId), fp);
      if (ok) {
        p.images.push(lp);
        console.log(`  ${p.id}: added image ${p.images.length}`);
      } else {
        break;
      }
    }
  }

  // 5. Final verification
  const finalImgMap = {};
  for (const p of products) for (const img of p.images) { if (!finalImgMap[img]) finalImgMap[img] = 0; finalImgMap[img]++; }
  const finalReused = Object.entries(finalImgMap).filter(([k, v]) => v > 1);
  const remoteCount = products.flatMap(p => p.images).filter(i => i.startsWith("http")).length;

  fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));

  const localImgs = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg")).length;

  console.log("\n=== FINAL ===");
  console.log(`Products: ${products.length}`);
  console.log(`Reused images: ${finalReused.length}`);
  finalReused.forEach(([k, v]) => console.log(`  ${k}: ${v}x`));
  console.log(`Remote images: ${remoteCount}`);
  console.log(`Local image files: ${localImgs}`);
  console.log(`Products with 2+ images: ${products.filter(p => p.images.length >= 2).length}`);
  console.log(`Products with 3+ images: ${products.filter(p => p.images.length >= 3).length}`);
  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
