"use client";

import { useState } from "react";
import type { Product } from "@/types";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/utils";
import { ShoppingBag, Star, Minus, Plus, Check } from "@/components/ui/Icons";
import Link from "next/link";
import ProductGallery from "./ProductGallery";
import Breadcrumb from "./Breadcrumb";
import ProductCard from "./ProductCard";
import {defaultVariant} from '@/lib/cart-lines';

export default function ProductDetail({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(()=>defaultVariant(product));
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product, quantity, selectedVariants);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: product.category, href: `/shop/${product.category}` },
          { label: product.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Gallery */}
        <ProductGallery images={product.images} alt={product.title} />

        {/* Info */}
        <div>
          {product.rating && (
            <div className="flex items-center gap-2 mb-3">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={i < Math.floor(product.rating!) ? "text-gold fill-gold" : "text-ivory/20"}
                  />
                ))}
              </div>
              <span className="text-sm text-ivory/50">
                {product.rating} ({product.reviewCount || 0} reviews)
              </span>
            </div>
          )}

          <h1 className="text-3xl font-serif text-ivory mb-4">{product.title}</h1>

          <div className="flex items-center gap-3 mb-6">
            <span className="text-3xl text-gold font-medium">{formatPrice(product.price)}</span>
            {product.compareAtPrice && (
              <span className="text-ivory/40 text-lg line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          <p className="text-ivory/70 leading-relaxed mb-6">{product.description}</p>

          {/* Variants */}
          {product.variants?.map((variant) => (
            <div key={variant.name} className="mb-6">
              <p className="text-sm text-gold tracking-wide uppercase mb-2">{variant.name}</p>
              <div className="flex flex-wrap gap-2">
                {variant.options.map((option) => (
                  <button
                    key={option}
                    onClick={() => setSelectedVariants((prev) => ({ ...prev, [variant.name]: option }))}
                    className={`px-4 py-2 rounded border text-sm transition-all ${
                      selectedVariants[variant.name] === option
                        ? "bg-gold text-espresso border-gold"
                        : "border-gold/20 text-ivory/70 hover:border-gold/40"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Quantity + Add */}
          <div className="flex items-center gap-4 mb-8">
            <div className="flex items-center border border-gold/20 rounded">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-2 text-ivory/60 hover:text-gold transition-colors"
              >
                <Minus size={16} />
              </button>
              <span className="px-4 text-ivory min-w-[40px] text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="px-3 py-2 text-ivory/60 hover:text-gold transition-colors"
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              onClick={handleAdd}
              className="btn-gold flex-1 rounded py-3 text-sm font-medium tracking-widest uppercase flex items-center justify-center gap-2"
            >
              {added ? (
                <>
                  <Check size={18} /> Added to Cart
                </>
              ) : (
                <>
                  <ShoppingBag size={18} /> Add to Cart
                </>
              )}
            </button>
          </div>

          {/* Specs */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="border border-gold/10 rounded-lg p-6 mb-6">
              <h3 className="text-sm font-medium text-gold tracking-wide uppercase mb-4">Specifications</h3>
              <dl className="space-y-2">
                {product.specifications.material && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Material</dt>
                    <dd className="text-ivory">{product.specifications.material}</dd>
                  </div>
                )}
                {product.specifications.dimensions && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Dimensions</dt>
                    <dd className="text-ivory">{product.specifications.dimensions}</dd>
                  </div>
                )}
                {product.specifications.weight && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Weight</dt>
                    <dd className="text-ivory">{product.specifications.weight}</dd>
                  </div>
                )}
                {product.specifications.woodType && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Wood Type</dt>
                    <dd className="text-ivory">{product.specifications.woodType}</dd>
                  </div>
                )}
                {product.specifications.color && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Color</dt>
                    <dd className="text-ivory">{product.specifications.color}</dd>
                  </div>
                )}
                {product.specifications.pieceCount && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-ivory/50">Piece Count</dt>
                    <dd className="text-ivory">{product.specifications.pieceCount}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="border border-gold/10 rounded p-3">
              <p className="text-xs text-gold uppercase tracking-wide mb-1">Shipping</p>
              <p className="text-xs text-ivory/50">$5 · Free at $70+</p>
            </div>
            <div className="border border-gold/10 rounded p-3">
              <p className="text-xs text-gold uppercase tracking-wide mb-1">Returns</p>
              <p className="text-xs text-ivory/50">7-day policy</p>
            </div>
            <div className="border border-gold/10 rounded p-3">
              <p className="text-xs text-gold uppercase tracking-wide mb-1">Warranty</p>
              <p className="text-xs text-ivory/50">1-year limited</p>
            </div>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-20">
          <h2 className="text-3xl font-serif text-ivory mb-8">You May Also Like</h2>
          <div className="gold-divider w-24 mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
