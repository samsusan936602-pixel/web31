import type { Product } from "@/types";

/**
 * Curated image-led sections may prefer photographed products. The full
 * catalogue always lists every product, including those awaiting photography.
 */
export function hasProductMedia(product: Product) {
  return product.images.some((image) => image.trim().length > 0);
}

export function getPrimaryProductImage(product: Product) {
  return product.images.find((image) => image.trim().length > 0);
}
