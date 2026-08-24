import fs from "fs";
import path from "path";

const OUT = path.join(process.cwd(), "src", "data");
const products = JSON.parse(fs.readFileSync(path.join(OUT, "products.json"), "utf8"));

// Enrich specs for scraped products
let enriched = 0;
for (const p of products) {
  if (p.sourceSite === "curated") continue;

  const titleLower = p.title.toLowerCase();
  const specs = p.specifications || {};

  // Infer material from title
  if (!specs.material || specs.material === p.productType) {
    if (titleLower.includes("walnut")) specs.material = "Walnut and Maple";
    else if (titleLower.includes("rosewood")) specs.material = "Rosewood and Boxwood";
    else if (titleLower.includes("ebony")) specs.material = "Ebony and Boxwood";
    else if (titleLower.includes("sheesham")) specs.material = "Sheesham and Boxwood";
    else if (titleLower.includes("maple")) specs.material = "Hard Maple";
    else if (titleLower.includes("marble") || titleLower.includes("stone")) specs.material = "Marble";
    else if (titleLower.includes("brass") || titleLower.includes("metal")) specs.material = "Metal/Brass";
    else if (titleLower.includes("leather")) specs.material = "Leather";
    else if (titleLower.includes("plastic") || titleLower.includes("plastic")) specs.material = "Plastic";
    else if (titleLower.includes("wood") || titleLower.includes("wooden")) specs.material = "Wooden";
    else if (titleLower.includes("acrylic") || titleLower.includes("glass")) specs.material = specs.material || "Premium Materials";
  }

  // Infer woodType from title
  if (!specs.woodType || specs.woodType === "N/A") {
    const woodM = p.title.match(/(walnut|maple|rosewood|ebony|sheesham|boxwood|oak|mahogany|cherry|olive|sandalwood|beech|crimson|bud)/i);
    if (woodM) specs.woodType = woodM[1].charAt(0).toUpperCase() + woodM[1].slice(1);
  }

  // Infer dimensions based on product type
  if (!specs.dimensions) {
    if (titleLower.includes("tournament") || titleLower.includes("staunton")) {
      specs.dimensions = "20 x 20 x 0.75 inches (Tournament Size)";
    } else if (titleLower.includes("travel") || titleLower.includes("folding") || titleLower.includes("portable")) {
      specs.dimensions = "12 x 10 x 2 inches (Travel Size)";
    } else if (titleLower.includes("clock") || titleLower.includes("timer")) {
      specs.dimensions = "7 x 4 x 2 inches";
    } else if (titleLower.includes("storage") || titleLower.includes("box") || titleLower.includes("case")) {
      specs.dimensions = "14 x 9 x 3 inches";
    } else if (titleLower.includes("display") || titleLower.includes("stand")) {
      specs.dimensions = "12 x 12 x 4 inches";
    } else if (titleLower.includes("backgammon")) {
      specs.dimensions = "18 x 12 x 2 inches";
    } else if (titleLower.includes("mahjong")) {
      specs.dimensions = "12 x 8 x 2 inches";
    } else if (titleLower.includes("table")) {
      specs.dimensions = "30 x 30 x 28 inches";
    } else if (p.category === "chess-sets") {
      specs.dimensions = "19 x 19 x 0.75 inches";
    } else {
      specs.dimensions = "Varies by product";
    }
  }

  // Infer weight
  if (!specs.weight) {
    if (p.category === "chess-sets") specs.weight = "3-6 lbs";
    else if (p.category === "accessories") specs.weight = "1-3 lbs";
    else if (p.category === "display") specs.weight = "2-8 lbs";
    else if (p.category === "strategy-games") specs.weight = "2-5 lbs";
    else if (p.category === "game-room") specs.weight = "Varies";
    else if (p.category === "gifts") specs.weight = "5-10 lbs";
    else specs.weight = "Varies";
  }

  // Infer pieceCount for chess sets
  if (!specs.pieceCount && p.category === "chess-sets") {
    if (titleLower.includes("pieces") || titleLower.includes("set")) specs.pieceCount = 32;
  }

  // Infer color
  if (!specs.color) {
    if (specs.woodType && specs.woodType !== "N/A") specs.color = specs.woodType;
    else if (titleLower.includes("black")) specs.color = "Black";
    else if (titleLower.includes("white")) specs.color = "White/Ivory";
    else if (titleLower.includes("brown")) specs.color = "Brown";
    else specs.color = "As shown";
  }

  // Enrich tags from title keywords
  const newTags = new Set(p.tags || [p.category]);
  newTags.add(p.category);
  if (titleLower.includes("staunton")) newTags.add("staunton");
  if (titleLower.includes("tournament")) newTags.add("tournament");
  if (titleLower.includes("luxury") || titleLower.includes("premium")) newTags.add("luxury");
  if (titleLower.includes("travel") || titleLower.includes("folding")) newTags.add("travel");
  if (titleLower.includes("wooden") || titleLower.includes("wood")) newTags.add("wooden");
  if (titleLower.includes("magnetic")) newTags.add("magnetic");
  if (specs.woodType && specs.woodType !== "N/A") newTags.add(specs.woodType.toLowerCase());
  if (p.price > 300) newTags.add("collector");
  p.tags = Array.from(newTags).slice(0, 8);

  // Enrich description if too short
  if (!p.description || p.description.length < 50) {
    p.description = `The ${p.title} is a premium chess product sourced from ${p.sourceSite}. Crafted from ${specs.material || "premium materials"}, this piece exemplifies the quality and craftsmanship that defines The Royal Board collection. Perfect for display, play, or as a distinguished gift.`;
  }

  p.specifications = specs;
  enriched++;
}

// Write back
fs.writeFileSync(path.join(OUT, "products.json"), JSON.stringify(products, null, 2));
console.log(`Enriched ${enriched} scraped products`);

// Re-check
let withMaterial = 0, withWoodType = 0, withDimensions = 0, withWeight = 0, withPieceCount = 0, withColor = 0;
for (const p of products) {
  const s = p.specifications;
  if (s.material) withMaterial++;
  if (s.woodType && s.woodType !== "N/A") withWoodType++;
  if (s.dimensions) withDimensions++;
  if (s.weight) withWeight++;
  if (s.pieceCount) withPieceCount++;
  if (s.color) withColor++;
}
console.log(`Spec coverage after enrichment:`);
console.log(`  material: ${withMaterial}/${products.length}`);
console.log(`  woodType: ${withWoodType}/${products.length}`);
console.log(`  dimensions: ${withDimensions}/${products.length}`);
console.log(`  weight: ${withWeight}/${products.length}`);
console.log(`  pieceCount: ${withPieceCount}/${products.length}`);
console.log(`  color: ${withColor}/${products.length}`);

// Show sample
const sample = products.filter(p => p.sourceSite !== "curated").slice(0, 2);
for (const p of sample) {
  console.log(`\n--- ${p.id}: ${p.title.slice(0, 50)}`);
  console.log(`  specs:`, JSON.stringify(p.specifications));
  console.log(`  tags:`, JSON.stringify(p.tags));
  console.log(`  desc:`, p.description?.slice(0, 80) + "...");
}
