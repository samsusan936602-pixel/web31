# Royal Board Homepage Repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair catalog-media failures and mobile shop friction, replace approximate payment marks with licensed brand SVG data, and refresh the homepage as a collector-grade editorial storefront.

**Architecture:** Keep products, routing, checkout, and local-only media intact. Add a small media resolver and validation script so cards never emit broken image requests; recover verifiable source photography into `public/images/products` and suppress products whose photography cannot be recovered. Consolidate payment rendering in one component, then compose a new homepage from focused sections using existing local lifestyle photography.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind CSS v4, Framer Motion, simple-icons, Node.js validation scripts.

---

### Task 1: Make product media deterministic

**Files:**
- Create: `src/lib/product-media.ts`
- Create: `scripts/verify-product-media.mjs`
- Modify: `src/data/products.json`
- Modify: `src/components/product/ProductCard.tsx`
- Modify: `src/components/product/ProductGallery.tsx`

- [x] **Step 1: Write a failing media-integrity assertion**

```js
assert.equal(report.duplicateProductIds.length, 0);
assert.equal(report.missingPrimaryImages.length, 0);
```

- [x] **Step 2: Run it and verify the current failure**

Run: `node scripts/verify-product-media.mjs`

Expected: reports duplicate `RB-CS-S014` / `RB-CS-S015` and missing local image paths.

- [x] **Step 3: Implement a local-image resolver**

```ts
export function primaryProductImage(product: Product) {
  return product.images.find((image) => image.startsWith("/images/products/")) ?? null;
}
```

- [x] **Step 4: Recover only real source photography and repair IDs**

```js
product.images = [localPath];
product.id = uniqueId;
```

Download only a source page's verified `og:image` into `public/images/products`; never use generated, remote-at-runtime, or reused product imagery. Products whose source photography cannot be recovered are excluded from catalog grids until media exists.

- [x] **Step 5: Re-run the media-integrity assertion**

Run: `node scripts/verify-product-media.mjs`

Expected: zero duplicate IDs, zero broken image paths in rendered catalog entries.

### Task 2: Make mobile filtering compact and accessible

**Files:**
- Modify: `src/components/product/ProductFilters.tsx`

- [x] **Step 1: Write a failing responsive interaction check**

```text
At 390px the initial viewport shows a visible product card without scrolling past all filters.
```

- [x] **Step 2: Confirm the current failure**

Run: `playwright-cli resize 390 844` and capture `/shop/`.

Expected: filters occupy the entire first viewport.

- [x] **Step 3: Implement a collapsed mobile filter panel**

```tsx
<button aria-expanded={mobileFiltersOpen} onClick={() => setMobileFiltersOpen((open) => !open)}>
  Filters & Sort
</button>
```

Keep the desktop sidebar unchanged; the mobile panel contains the same sort, price, and tag controls.

- [x] **Step 4: Verify the interaction**

Run: capture `/shop/` at 390px and 1440px.

Expected: product content is visible on mobile at entry; desktop retains its sidebar.

### Task 3: Replace approximate payment marks

**Files:**
- Modify: `package.json`
- Modify: `src/components/ui/PaymentIcons.tsx`
- Modify: `src/components/layout/Footer.tsx`
- Modify: `src/app/payment-methods/page.tsx`
- Modify: `src/app/checkout/page.tsx`

- [x] **Step 1: Write a failing icon-source check**

```text
PaymentIcons must import brand paths from simple-icons and may not contain SVG <text> nodes.
```

- [x] **Step 2: Confirm the current failure**

Run: `rg "<text|DISCOVER|fontFamily" src/components/ui/PaymentIcons.tsx`

Expected: custom text-based marks are found.

- [x] **Step 3: Render each accepted payment brand from Simple Icons data**

```tsx
<svg viewBox="0 0 24 24" aria-label={title} role="img">
  <path d={icon.path} fill={`#${icon.hex}`} />
</svg>
```

Use one normalized card wrapper and keep all existing labels and accessibility names.

- [x] **Step 4: Verify payment surfaces**

Run: inspect Footer, `/payment-methods/`, and checkout payment choices at desktop and mobile widths.

Expected: marks are legible, equal in visual weight, and no manually approximated wordmark remains.

### Task 4: Recompose the homepage

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/home/Hero.tsx`
- Modify: `src/components/home/FeaturedProducts.tsx`
- Modify: `src/components/home/CategoryGrid.tsx`
- Modify: `src/components/home/BrandStory.tsx`
- Modify: `src/components/home/GiftSection.tsx`
- Modify: `src/components/home/Lifestyle.tsx`

- [x] **Step 1: Define the failure criteria in a visual checklist**

```text
The first viewport has one primary CTA, text remains readable over its local image, and featured cards align their price/action rows.
```

- [x] **Step 2: Confirm the existing homepage's repetitive section rhythm**

Run: capture `/` at 1440px and 390px.

Expected: hero-first, repeated centered headings, and no compact proof/collection transition.

- [x] **Step 3: Implement the collector-gallery composition**

```tsx
<Hero />
<CollectionProof />
<FeaturedProducts />
<CategoryGrid />
<BrandStory />
<GiftSection />
```

Use the current local chess and lifestyle photography, a refined ink/ivory/brass palette, asymmetric editorial spacing, and no new remote assets.

- [x] **Step 4: Verify static export and rendered pages**

Run: `npm run build`, then capture `/`, `/shop/`, and `/payment-methods/` at 1440px and 390px.

Expected: static export succeeds; no broken product images; all primary actions, filters, and payment marks remain usable.
