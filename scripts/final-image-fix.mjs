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
let unsIdx = 0;
function nextUnsplash() {
  const id = UNSPLASH[unsIdx % UNSPLASH.length];
  unsIdx++;
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;
}

async function run() {
  console.log("=== Final Image Fix ===\n");

  // 1. Fix remaining reused images - download unique for each duplicate
  const imgMap = {};
  for (const p of products) {
    for (const img of p.images) {
      if (!imgMap[img]) imgMap[img] = [];
      imgMap[img].push(p.id);
    }
  }
  const reused = Object.entries(imgMap).filter(([k, v]) => v.length > 1);
  console.log(`Reused images: ${reused.length}`);

  for (const [img, ids] of reused) {
    // Keep first, replace rest
    for (let i = 1; i < ids.length; i++) {
      const pid = ids[i];
      const p = products.find(x => x.id === pid);
      if (!p) continue;
      const idx = p.images.indexOf(img);
      if (idx === -1) continue;

      const fn = `${pid}-${idx + 1}-fix.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const url = nextUnsplash();
      const ok = await dlImg(url, fp);
      if (ok) {
        p.images[idx] = lp;
        console.log(`  ${pid}[${idx}] -> ${lp}`);
      } else {
        // Try with different Unsplash
        const url2 = nextUnsplash();
        const ok2 = await dlImg(url2, fp);
        if (ok2) { p.images[idx] = lp; console.log(`  ${pid}[${idx}] -> ${lp} (retry)`); }
        else { p.images[idx] = url2; console.log(`  ${pid}[${idx}] -> remote fallback`); }
      }
    }
  }

  // 2. Fix all remote URLs
  console.log("\nFixing remote URLs...");
  for (const p of products) {
    for (let i = 0; i < p.images.length; i++) {
      if (!p.images[i].startsWith("http")) continue;
      const fn = `${p.id}-${i + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      // Try the remote URL first
      let ok = await dlImg(p.images[i], fp);
      if (!ok) {
        // Try Unsplash
        ok = await dlImg(nextUnsplash(), fp);
      }
      if (ok) {
        p.images[i] = lp;
        console.log(`  ${p.id}[${i}] -> local`);
      }
    }
  }

  // 3. Ensure min 2 images per product
  console.log("\nEnsuring min 2 images...");
  for (const p of products) {
    while (p.images.length < 2) {
      const fn = `${p.id}-${p.images.length + 1}.jpg`;
      const fp = path.join(IMG, fn);
      const lp = `/images/products/${fn}`;
      const ok = await dlImg(nextUnsplash(), fp);
      if (ok) { p.images.push(lp); console.log(`  ${p.id}: added`); }
      else break;
    }
  }

  // Write
  fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));

  // Verify
  const finalMap = {};
  for (const p of products) for (const img of p.images) { if (!finalMap[img]) finalMap[img] = 0; finalMap[img]++; }
  const finalReused = Object.entries(finalMap).filter(([k, v]) => v > 1);
  const remote = products.flatMap(p => p.images).filter(i => i.startsWith("http")).length;
  const localImgs = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg")).length;

  console.log("\n=== RESULT ===");
  console.log(`Products: ${products.length}`);
  console.log(`Reused: ${finalReused.length}`);
  finalReused.forEach(([k, v]) => console.log(`  ${k}: ${v}x`));
  console.log(`Remote: ${remote}`);
  console.log(`Local files: ${localImgs}`);
  console.log(`2+ images: ${products.filter(p => p.images.length >= 2).length}`);
  console.log(`3+ images: ${products.filter(p => p.images.length >= 3).length}`);
  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
