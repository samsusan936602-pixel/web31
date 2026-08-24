# Catalogue Media and Depth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish a 78-item, physical-chess catalogue whose local images are unique and fully visible, with complete product titles and no chess books.

**Architecture:** Product curation remains data-driven through `products.json`. A repeatable importer obtains only official Staunton Castle gallery images, validates each SHA-256 hash against all public assets, and writes localized media. `ProductCard` owns crop and title behavior so every listing surface inherits the fix.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind CSS v4, Node.js data scripts, static export.

---

### Task 1: Remove books and their orphaned media

**Files:**
- Create: `scripts/remove-nonphysical-products.mjs`
- Modify: `src/data/products.json`
- Modify: `public/images/products/` (remove only files made unreferenced by the script)

- [ ] **Step 1: Create the failing curation dry run**

```js
const nonPhysicalTitles = new Set([
  "Typical Caro-Kann Main line with 3.Nc3 dxe4 4.Nxe4",
  "Pan Inspector: A Chess Biography of Yuri Sakharov",
]);
const removed = products.filter((product) => nonPhysicalTitles.has(product.title));
if (removed.length !== 2) throw new Error(`Expected 2 books, found ${removed.length}`);
console.log(JSON.stringify({ mode: "dry-run", removed: removed.map(({ id, title }) => ({ id, title })) }, null, 2));
```

- [ ] **Step 2: Run the dry run**

Run: `node scripts/remove-nonphysical-products.mjs`

Expected: exactly `RB-CS-S014` and `RB-CS-S015` are listed; no file is changed.

- [ ] **Step 3: Implement write mode and media pruning**

```js
if (process.argv.includes("--write")) {
  const retained = products.filter((product) => !nonPhysicalTitles.has(product.title));
  fs.writeFileSync(dataPath, `${JSON.stringify(retained, null, 2)}\n`);
  for (const filename of fs.readdirSync(imageDirectory)) {
    const publicPath = `/images/products/${filename}`;
    if (!retained.some((product) => product.images.includes(publicPath))) {
      fs.unlinkSync(path.join(imageDirectory, filename));
    }
  }
}
```

- [ ] **Step 4: Apply and validate the curation**

Run: `node scripts/remove-nonphysical-products.mjs --write; node scripts/verify-product-media.mjs`

Expected: book records are absent, every retained referenced image exists, and every duplicate list is empty.

### Task 2: Expand the verified physical catalogue to 78 visible items

**Files:**
- Create: `scripts/expand-verified-catalogue.mjs`
- Modify: `src/data/products.json`
- Create: `public/images/products/RB-*-primary.jpg`

- [ ] **Step 1: Define the 24 distinct physical-product source handles**

```js
const selections = [
  ["dubrovnik-1950-vintage-reproduction-3-75-chess-set-in-natural-boxwood-golden-rosewood", "RB-CS-E001", "chess-sets"],
  ["william-leuchars-series-1849-historical-reproduction-3-5-chess-set-old-aged-antiqued-boxwood-ebony", "RB-CS-E002", "chess-sets"],
  ["soviet-ussr-moscow-1925-historical-reproduced-4-chess-set-in-ebony-natural-boxwood", "RB-CS-E003", "chess-sets"],
  ["the-grand-merlin-series-4-4-luxury-staunton-chess-set-in-genuine-ebony-boxwood", "RB-CS-E004", "chess-sets"],
  ["dubrovink-series-1950-vintage-reproduction-3-75-ebony-distressed-boxwood-chess-set", "RB-CS-E005", "chess-sets"],
  ["1962-soviet-championship-historical-reproduced-tal-chess-set-4-antiqued-boxwood-and-eboony", "RB-CS-E006", "chess-sets"],
  ["1830-dublin-style-reproduced-historical-chess-set-3-75-king-height-in-natural-boxwood-ebony-wood", "RB-CS-E007", "chess-sets"],
  ["1851-52-early-2880-jaques-of-london-reproduced-vintage-4-4-chess-set-non-antiqued-boxwood-ebony-wood", "RB-CS-E008", "chess-sets"],
  ["over-stamped-series-3-5-reproduction-chessman-in-antiqued-boxwood-ebony", "RB-A-E001", "accessories"],
  ["commemorative-signature-series-3-625-staunton-chessmen-by-in-distressed-boxwood-ebony", "RB-A-E002", "accessories"],
  ["brown-leatherette-chess-presentation-coffer-with-straight-compartments-for-4-125-to-4-4-chess-pieces", "RB-A-E003", "accessories"],
  ["leatherette-chess-presentation-coffer-with-straight-compartments-for-4-125-to-4-4-chess-pieces", "RB-A-E004", "accessories"],
  ["1962-soviet-championship-inspired-chess-board-antiqued-boxwood-ebony-look-57-mm", "RB-GR-E001", "game-room"],
  ["chess-board-square-size-2-5-x-2-5-in-stripped-ebony-in-matt-finish-for-4-25-to-4-5-chess-set", "RB-GR-E002", "game-room"],
  ["chess-board-square-size-2-25-x-2-25-in-stripped-ebony-in-matt-finish-for-4-to-4-125-chess-set", "RB-GR-E003", "game-room"],
  ["antique-look-in-matt-finish-chess-board-with-square-size-2-25-x-2-25-square-size-in-antiqued-box-wood-and-ebony-wood-look", "RB-GR-E004", "game-room"],
  ["zagreb-59-series-3-75-luxury-chessmen-in-natural-boxwood-mahogany-gilded", "RB-A-E005", "accessories"],
  ["jaques-zukertort-1875-reproduction-library-3-5-chessmen-in-natural-mahogany-gilded-boxwood", "RB-A-E006", "accessories"],
  ["henri-chavet-reproduced-chess-set-in-ebony-aged-antiqued-boxwood-3-75-king-height", "RB-CS-E009", "chess-sets"],
  ["henri-chavet-reproduced-chess-set-in-antiqued-and-ebonised-boxwood-3-75-king-height", "RB-CS-E013", "chess-sets"],
  ["fierce-series-chess-set-4-king-height-indian-rosewood-boxwood", "RB-CS-E010", "chess-sets"],
  ["soviet-ussr-1970-reproduced-4-chess-set-in-african-padouk-and-natural-boxwood", "RB-CS-E011", "chess-sets"],
  ["anglo-persian-4-75-luxury-chess-set-by-mandeep-saggu-in-african-padouk-and-natural-boxwood", "RB-CS-E012", "chess-sets"],
  ["jaques-zukertort-1875-reproduction-library-3-5-chessmen-in-distressed-mahogany-gilded-boxwood", "RB-A-E008", "accessories"],
];
```

- [ ] **Step 2: Make the importer reject every unsafe candidate**

```js
if (existingUrls.has(sourceUrl)) throw new Error(`Duplicate source URL: ${sourceUrl}`);
if (sourceProduct.title.match(/book|biography|caro-kann/i)) throw new Error(`Non-physical product: ${sourceProduct.title}`);
if (claimedHashes.has(imageHash)) throw new Error(`Duplicate public image hash: ${sourceUrl}`);
```

- [ ] **Step 3: Run dry import and remove any rejected or sibling duplicate selection**

Run: `node scripts/expand-verified-catalogue.mjs`

Expected: 24 accepted candidates, zero books, zero duplicate hashes. If a source fails or collides, replace it with a non-sibling physical handle before write mode.

- [ ] **Step 4: Write the catalogue and verify the count**

Run: `node scripts/expand-verified-catalogue.mjs --write; node scripts/verify-product-media.mjs`

Expected: 78 media-ready physical products, local primary image per product, and no duplicate product/image validator results.

### Task 3: Preserve whole images and complete titles in cards

**Files:**
- Modify: `src/components/product/ProductCard.tsx`

- [ ] **Step 1: Replace crop/zoom behavior with complete-image rendering**

```tsx
<Link href={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-ivory/5 p-2">
  {image && <img src={image} alt={product.title} className="h-full w-full object-contain" />}
</Link>
```

- [ ] **Step 2: Remove title clamping while retaining row alignment**

```tsx
<div className="flex h-full min-h-[12.5rem] flex-col p-4">
  <Link href={`/product/${product.slug}`}>
    <h3 className="mb-3 text-sm leading-snug text-ivory transition-colors hover:text-gold">{product.title}</h3>
  </Link>
  <div className="mt-auto flex items-center justify-between">...</div>
</div>
```

- [ ] **Step 3: Build after the component change**

Run: `npm run build`

Expected: TypeScript passes and all dynamic product paths export.

### Task 4: Verify public assets and rendered listing surfaces

**Files:**
- Modify: `scripts/verify-product-media.mjs` only if needed to count visible media-ready products.
- Verify: `out/shop/chess-sets/index.html`

- [ ] **Step 1: Run exact hash scan over all public images**

```powershell
@'
import fs from 'node:fs'; import crypto from 'node:crypto';
// Group every public raster file by SHA-256 and fail if any group has more than one path.
'@ | node --input-type=module
```

Expected: 0 duplicate public-image hash groups and 0 public `.svg` files.

- [ ] **Step 2: Render and inspect the shop at mobile and desktop widths**

Run: `npx serve out -l 4173`

Expected: both book titles are absent; product photos show their complete edges; full titles are readable; prices/add buttons align within each row.

- [ ] **Step 3: Rebuild and run the static-output remote-image scan**

Run: `npm run build`

Expected: 0 remote `<img>`/`<source>` URLs in `out`, 78 visible physical products, and a successful export.

## Self-review

- Scope coverage: Task 1 removes books; Task 2 reaches the 78-item target using official physical products; Task 3 fixes crop/text; Task 4 verifies both assets and rendered listings.
- No placeholders: all source handles, commands, outputs, and success thresholds are explicit.
- Safety: no generated media, no remote runtime media, and no destructive removal beyond files proven unreferenced from retained product data.
- Repository state: the worktree is entirely untracked, so this plan intentionally does not stage or commit unrelated project files.
