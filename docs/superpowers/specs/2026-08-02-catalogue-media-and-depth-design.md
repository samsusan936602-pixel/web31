# Catalogue media, classification, and depth

## Goal

Make the catalogue visually complete and truthful: do not show chess books in Chess Sets, do not crop product photos or truncate product titles, and grow the visible collection with real, independently photographed products.

## Scope

- Remove the two chess-book products from the published product dataset and their now-unreferenced public images.
- Keep `chess-sets` limited to physical chess sets, boards, and chess pieces; do not add a books category.
- Change product cards to use a stable square media frame with `object-contain`, an intentional neutral surface, and no zoom effect that can crop the image.
- Remove title clamping. The full product title must remain visible, while each grid row still aligns price and add-to-cart controls at the bottom.
- Add 24 real-source physical products, targeting 78 media-ready visible products after books are removed. Each product must have:
  - a direct official source URL;
  - a local primary image from that product's official gallery;
  - a unique SHA-256 image hash across all public assets;
  - no remote runtime image URL;
  - no curated or book entry.
- Keep existing products with unavailable official photography out of grid listings rather than showing a placeholder tile.

## Data and media rules

- Product import is a repeatable script with dry-run and write modes.
- The script must reject a duplicate source URL, duplicate ID, non-local image path, unavailable image, or image hash already in public assets.
- Any image no longer referenced after books are removed is pruned from `public/images/products`.
- Validation passes only when the product-media validator and an all-public-image hash scan both report zero duplicate groups.

## Card behavior

- Media frame: square, `object-contain`, no hover scale that can conceal edges.
- Content area: flex column, full title, price/add action pinned to its bottom.
- The grid stretches cards in a row to its tallest card, preserving aligned prices without hiding title text.
- Preserve the existing dark walnut/antique-gold design system and responsive two-column mobile grid.

## Verification

1. Confirm the two book records are absent from `products.json` and `/shop/chess-sets`.
2. Confirm the visible catalogue has 78 products with local, unique images.
3. Run the product-media validator and a public-asset SHA-256 scan.
4. Build static export successfully.
5. Render `/shop/chess-sets/` at mobile and desktop widths; verify complete images, complete titles, and aligned bottom actions.

## Deliberate exclusions

- No generated product images, text/SVG placeholders, or remote images.
- No payment/backend work.
- No chess books or educational products in the catalogue.
