"use client";

import { useState, useMemo, useEffect } from "react";
import { Search as SearchIcon, X } from "@/components/ui/Icons";
import Link from "next/link";
import type { Product } from "@/types";
import { productService } from "@/services/product.service";
import ProductCard from "@/components/product/ProductCard";
import Breadcrumb from "@/components/product/Breadcrumb";
import { hasProductMedia } from "@/lib/product-media";

const SUGGESTED_SEARCHES = [
  "Walnut Chess Set",
  "Tournament",
  "Storage Box",
  "Travel Chess",
  "Backgammon",
  "Gift Set",
  "Display Stand",
  "Chess Clock",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"relevance" | "price-asc" | "price-desc" | "rating">("relevance");

  useEffect(() => {
    productService.getProducts().then((p) => {
      setAllProducts(p.filter(hasProductMedia));
      setLoading(false);
    });
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    let filtered = allProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.specifications?.material?.toLowerCase().includes(q) ||
        p.specifications?.woodType?.toLowerCase().includes(q)
    );

    if (selectedCategory !== "all") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    if (sortBy === "price-asc") filtered = [...filtered].sort((a, b) => a.price - b.price);
    else if (sortBy === "price-desc") filtered = [...filtered].sort((a, b) => b.price - a.price);
    else if (sortBy === "rating") filtered = [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));

    return filtered;
  }, [query, allProducts, selectedCategory, sortBy]);

  const categories = useMemo(() => {
    const cats = new Set(allProducts.map((p) => p.category));
    return ["all", ...Array.from(cats)];
  }, [allProducts]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Search" }]} />

      {/* Search bar */}
      <div className="mb-8">
        <div className="relative max-w-2xl">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for chess sets, accessories, games..."
            className="w-full bg-walnut/30 border border-gold/20 rounded-lg pl-12 pr-10 py-4 text-ivory text-sm placeholder:text-ivory/40 focus:border-gold transition-colors"
            autoFocus
          />
          <SearchIcon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/50" />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory/40 hover:text-gold transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Suggested searches */}
        {!query && (
          <div className="mt-6">
            <p className="text-sm text-ivory/40 mb-3">Popular searches:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SEARCHES.map((s) => (
                <button
                  key={s}
                  onClick={() => setQuery(s)}
                  className="text-xs px-4 py-2 rounded-full border border-gold/20 text-ivory/60 hover:border-gold/40 hover:text-gold transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {query && (
        <>
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <p className="text-sm text-ivory/60">
              {loading ? "Searching..." : `${results.length} result${results.length !== 1 ? "s" : ""} for "${query}"`}
            </p>
            {!loading && results.length > 0 && (
              <div className="flex items-center gap-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-walnut border border-gold/20 rounded px-3 py-2 text-sm text-ivory"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === "all" ? "All Categories" : c.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="bg-walnut border border-gold/20 rounded px-3 py-2 text-sm text-ivory"
                >
                  <option value="relevance">Relevance</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            )}
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-walnut/30 rounded-lg h-96 animate-pulse border border-gold/5" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <SearchIcon size={48} className="text-gold/20 mb-4" />
              <h2 className="text-2xl font-serif text-ivory mb-2">No Results Found</h2>
              <p className="text-ivory/50 mb-6">
                We couldn&apos;t find anything matching &ldquo;{query}&rdquo;. Try a different search term.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTED_SEARCHES.slice(0, 4).map((s) => (
                  <button
                    key={s}
                    onClick={() => setQuery(s)}
                    className="text-xs px-4 py-2 rounded-full border border-gold/20 text-ivory/60 hover:border-gold/40 hover:text-gold transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <Link
                href="/shop/chess-sets"
                className="btn-gold rounded px-8 py-3 text-sm font-medium tracking-widest uppercase mt-6"
              >
                Browse All Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
