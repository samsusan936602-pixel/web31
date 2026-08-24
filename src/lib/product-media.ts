import type { Product } from "@/types";

/**
 * A product card needs an actual, localized primary photograph.  Products that
 * are still awaiting photography remain reachable by URL, but are not shown
 * as empty catalogue tiles.
 */
export function hasProductMedia(product: Product) {
  return product.images.some((image) => image.trim().length > 0);
}

export function getPrimaryProductImage(product: Product) {
  return product.images.find((image) => image.trim().length > 0);
}
