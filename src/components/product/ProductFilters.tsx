"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/types";
import ProductCard from "./ProductCard";
import { formatPrice } from "@/lib/utils";
import { hasProductMedia } from "@/lib/product-media";

interface ProductFiltersProps {
  products: Product[];
  category?: string;
}

interface FilterControlsProps {
  allTags: string[];
  filteredCount: number;
  priceCeiling: number;
  priceRange: [number, number];
  selectedTags: string[];
  sortBy: "price-asc" | "price-desc" | "rating" | "newest";
  onPriceRangeChange: (range: [number, number]) => void;
  onSelectedTagsChange: (tags: string[]) => void;
  onSortByChange: (sort: "price-asc" | "price-desc" | "rating" | "newest") => void;
}

function FilterControls({
  allTags,
  filteredCount,
  priceCeiling,
  priceRange,
  selectedTags,
  sortBy,
  onPriceRangeChange,
  onSelectedTagsChange,
  onSortByChange,
}: FilterControlsProps) {
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="product-sort" className="mb-3 block text-xs font-medium tracking-[0.16em] text-gold uppercase">Sort by</label>
        <select
          id="product-sort"
          value={sortBy}
          onChange={(event) => onSortByChange(event.target.value as typeof sortBy)}
          className="w-full rounded border border-gold/20 bg-walnut px-3 py-2 text-sm text-ivory"
        >
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-medium tracking-[0.16em] text-gold uppercase">Price range</h3>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-ivory/60">
            <span>{formatPrice(priceRange[0])}</span><span>—</span><span>{formatPrice(priceRange[1])}</span>
          </div>
          <input
            type="range"
            min="0"
            max={priceCeiling}
            step="50"
            value={priceRange[1]}
            onChange={(event) => onPriceRangeChange([priceRange[0], Number(event.target.value)])}
            className="w-full accent-gold"
            aria-label="Maximum price"
          />
        </div>
      </div>

      {allTags.length > 0 && (
        <div>
          <h3 className="mb-3 text-xs font-medium tracking-[0.16em] text-gold uppercase">Refine</h3>
          <div className="flex flex-wrap gap-2">
            {allTags.map((tag) => {
              const selected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectedTagsChange(selected ? selectedTags.filter((item) => item !== tag) : [...selectedTags, tag])}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${selected ? "border-gold bg-gold text-espresso" : "border-gold/20 text-ivory/60 hover:border-gold/40"}`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="border-t border-gold/10 pt-4 text-xs tracking-wide text-ivory/40">{filteredCount} curated products</p>
    </div>
  );
}

export default function ProductFilters({ products }: ProductFiltersProps) {
  const mediaReadyProducts = useMemo(() => products.filter(hasProductMedia), [products]);
  const priceCeiling = Math.max(...mediaReadyProducts.map((product) => product.price), 0);
  const [sortBy, setSortBy] = useState<"price-asc" | "price-desc" | "rating" | "newest">("price-asc");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, priceCeiling]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    mediaReadyProducts.forEach((product) => product.tags.forEach((tag) => tags.add(tag)));
    return Array.from(tags).slice(0, 10);
  }, [mediaReadyProducts]);

  const filtered = useMemo(() => {
    let result = mediaReadyProducts.filter((product) => product.price >= priceRange[0] && product.price <= priceRange[1]);
    if (selectedTags.length > 0) result = result.filter((product) => product.tags.some((tag) => selectedTags.includes(tag)));
    if (sortBy === "price-asc") result = [...result].sort((a, b) => a.price - b.price);
    else if (sortBy === "price-desc") result = [...result].sort((a, b) => b.price - a.price);
    else if (sortBy === "rating") result = [...result].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return result;
  }, [mediaReadyProducts, priceRange, selectedTags, sortBy]);

  const controls = {
    allTags,
    filteredCount: filtered.length,
    priceCeiling,
    priceRange,
    selectedTags,
    sortBy,
    onPriceRangeChange: setPriceRange,
    onSelectedTagsChange: setSelectedTags,
    onSortByChange: setSortBy,
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((open) => !open)}
          aria-expanded={mobileFiltersOpen}
          aria-controls="mobile-product-filters"
          className="flex w-full items-center justify-between rounded border border-gold/25 bg-walnut/40 px-4 py-3 text-sm tracking-[0.12em] text-ivory uppercase"
        >
          <span>Filter &amp; sort</span><span className="text-gold">{mobileFiltersOpen ? "−" : "+"}</span>
        </button>
        {mobileFiltersOpen && (
          <div id="mobile-product-filters" className="mt-3 rounded border border-gold/15 bg-walnut/30 p-4">
            <FilterControls {...controls} />
          </div>
        )}
      </div>

      <aside className="hidden w-64 flex-shrink-0 lg:block">
        <div className="sticky top-28 rounded border border-gold/10 bg-walnut/15 p-5">
          <FilterControls {...controls} />
        </div>
      </aside>

      <div className="flex-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-lg text-ivory/40">No products found.</p>
            <p className="mt-2 text-sm text-ivory/30">Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </div>
  );
}
