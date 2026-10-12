"use client";

import Link from "next/link";
import { ShoppingBag, Star } from "@/components/ui/Icons";
import type { Product } from "@/types";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/utils";
import { getPrimaryProductImage } from "@/lib/product-media";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const image = getPrimaryProductImage(product);
  const rating = product.rating;

  return (
    <div className="card-hover group flex h-full flex-col overflow-hidden rounded-lg border border-gold/5 bg-walnut/30 hover:border-gold/20">
      {/* Image */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-square shrink-0 overflow-hidden bg-ivory/5 p-2"
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.title}
            className="h-full w-full object-contain"
          />
        )}
        {!image && <div className="flex h-full items-center justify-center px-6 text-center"><p className="text-sm text-ivory/50">Product photography coming soon</p></div>}
        {product.compareAtPrice && (
          <span className="absolute top-3 left-3 bg-burgundy text-ivory text-xs px-2 py-1 rounded">
            Sale
          </span>
        )}
        {product.featured && (
          <span className="absolute top-3 right-3 bg-gold/90 text-espresso text-xs px-2 py-1 rounded font-medium">
            Featured
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="flex min-h-[12.5rem] flex-1 flex-col p-4">
        {/* Rating */}
        <div className="min-h-5 mb-2">
          {rating !== undefined && (
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  className={
                    i < Math.floor(rating)
                      ? "text-gold fill-gold"
                      : "text-ivory/20"
                  }
                />
              ))}
              <span className="text-xs text-ivory/40 ml-1">({product.reviewCount || 0})</span>
            </div>
          )}
        </div>

        {/* Title */}
        <Link href={`/product/${product.slug}`}>
          <h3 className="mb-3 break-words text-sm leading-snug text-ivory transition-colors hover:text-gold">
            {product.title}
          </h3>
        </Link>

        {/* Price + Add */}
        <div className="mt-auto flex items-center justify-between">
          <div>
            <span className="text-gold font-medium text-lg">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && (
              <span className="text-ivory/40 text-sm line-through ml-2">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>
          <button
            onClick={() => addItem(product)}
            className="w-9 h-9 rounded-full bg-gold/10 hover:bg-gold text-gold hover:text-espresso flex items-center justify-center transition-all duration-300"
            aria-label="Add to cart"
          >
            <ShoppingBag size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
