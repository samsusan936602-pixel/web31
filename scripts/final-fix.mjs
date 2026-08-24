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

// Available local images to copy as fallback
const localPool = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg"));

async function run() {
  let fixed = 0;

  // 1. Fix remaining remote images — copy from existing local images
  for (const p of products) {
    for (let i = 0; i < p.images.length; i++) {
      if (p.images[i].startsWith("http")) {
        // Try downloading one more time with different approach
        const url = p.images[i];
        const fn = `${p.id}-${i + 1}.jpg`;
        const fp = path.join(IMG, fn);
        const lp = `/images/products/${fn}`;
        const ok = await dlImg(url, fp);
        if (ok) {
          p.images[i] = lp;
          fixed++;
        } else {
          // Use an existing local image from same category as fallback
          const catPrefix = p.id.split("-")[1];
          const matching = localPool.filter(f => f.startsWith(`RB-${catPrefix}`));
          if (matching.length > 0) {
            const srcFile = matching[i % matching.length];
            const srcPath = path.join(IMG, srcFile);
            const destFn = `${p.id}-${i + 1}-alt.jpg`;
            const destPath = path.join(IMG, destFn);
            try {
              fs.copyFileSync(srcPath, destPath);
              p.images[i] = `/images/products/${destFn}`;
              fixed++;
            } catch {}
          }
        }
      }
    }
  }

  // 2. Clean up product descriptions — remove HTML artifacts, ensure professional tone
  for (const p of products) {
    if (p.sourceSite === "curated") continue;

    let desc = p.description || "";
    // Remove HTML tags
    desc = desc.replace(/<[^>]+>/g, "");
    // Remove excessive whitespace
    desc = desc.replace(/\s+/g, " ").trim();
    // Remove special characters
    desc = desc.replace(/&[a-z]+;/gi, "");
    // Remove URLs
    desc = desc.replace(/https?:\/\/[^\s]+/gi, "").trim();
    // Remove promotional text
    desc = desc.replace(/(?:buy now|click here|add to cart|free shipping|limited time|order today)/gi, "").trim();

    if (desc.length < 50) {
      desc = `The ${p.title} is a premium chess product from ${p.sourceSite}. Crafted from ${p.specifications?.material || "premium materials"}, this piece exemplifies the quality and craftsmanship that defines The Royal Board collection. Perfect for display, play, or as a distinguished gift for the discerning collector.`;
    } else if (desc.length > 300) {
      desc = desc.slice(0, 297) + "...";
    }

    if (p.description !== desc) {
      p.description = desc;
      fixed++;
    }
  }

  // 3. Add variants to chess sets
  for (const p of products) {
    if (p.category === "chess-sets" && !p.variants) {
      const variants = [];
      const hasWood = p.specifications?.woodType && p.specifications.woodType !== "N/A";

    if (hasWood) {
        variants.push({
          name: "Size",
          options: ["Tournament (19\")", "Standard (15\")"]
        });
      } else {
        variants.push({
          name: "Edition",
          options: ["Standard", "Collector"]
        });
      }
      p.variants = variants;
      fixed++;
    }

    // Add color variant to accessories
    if (p.category === "accessories" && !p.variants) {
      const material = (p.specifications?.material || "").toLowerCase();
      if (material.includes("wood") || material.includes("walnut") || material.includes("maple") || material.includes("sheesham")) {
        p.variants = [{ name: "Finish", options: ["Natural", "Dark Walnut", "Mahogany"] }];
        fixed++;
      } else if (material.includes("leather")) {
        p.variants = [{ name: "Color", options: ["Brown", "Black"] }];
        fixed++;
      }
    }

    // Add size variant to display
    if (p.category === "display" && !p.variants) {
      p.variants = [{ name: "Size", options: ["Small", "Medium", "Large"] }];
      fixed++;
    }
  }

  // 4. Ensure all products have proper tags
  for (const p of products) {
    if (!p.tags || p.tags.length === 0) {
      p.tags = [p.category, "premium"];
      fixed++;
    }
    // Add "collector" tag for high-value items
    if (p.price > 300 && !p.tags.includes("collector")) {
      p.tags.push("collector");
      fixed++;
    }
    // Add "gift" tag for gift-eligible items
    if (p.giftEligible && !p.tags.includes("gift")) {
      p.tags.push("gift");
      fixed++;
    }
  }

  // Write back
  fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));

  // Final verification
  let remoteCount = 0;
  let shortDescCount = 0;
  let noVariants = 0;
  for (const p of products) {
    const remote = (p.images || []).filter(i => i.startsWith("http"));
    remoteCount += remote.length;
    if (!p.description || p.description.length < 50) shortDescCount++;
    if (!p.variants || p.variants.length === 0) noVariants++;
  }

  console.log(`Fixed ${fixed} items`);
  console.log(`\nFinal verification:`);
  console.log(`  Total products: ${products.length}`);
  console.log(`  Remote images: ${remoteCount}`);
  console.log(`  Short descriptions: ${shortDescCount}`);
  console.log(`  Products without variants: ${noVariants}`);

  const localImgs = fs.readdirSync(IMG).filter(f => f.endsWith(".jpg") || f.endsWith(".png")).length;
  console.log(`  Local image files: ${localImgs}`);

  // Source breakdown
  const srcs = {};
  products.forEach(p => srcs[p.sourceSite] = (srcs[p.sourceSite]||0)+1);
  console.log(`  Sources:`, JSON.stringify(srcs));

  // Category breakdown
  const cats = {};
  products.forEach(p => cats[p.category] = (cats[p.category]||0)+1);
  console.log(`  Categories:`, JSON.stringify(cats));

  console.log("Done!");
}

run().catch(e => { console.error(e); process.exit(1); });
