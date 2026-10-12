import type { Product, Category } from "@/types";
import { apiClient } from "./api-client";
import productsData from "@/data/products.json";

let cachedProducts: Product[] | null = null;

function loadProductsFromJson(): Product[] {
  if (cachedProducts) return cachedProducts;
  cachedProducts = productsData as Product[];
  return cachedProducts;
}

export const productService = {
  async getProducts(filters?: {
    category?: string;
    subcategory?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: "price-asc" | "price-desc" | "rating" | "newest";
    featured?: boolean;
    giftEligible?: boolean;
    search?: string;
  }): Promise<Product[]> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            params.set(key, String(value));
          }
        });
      }
      return await apiClient<Product[]>(`/api/products?${params.toString()}`);
    } catch {
      // The local catalogue is the source of truth for this static deployment.
      let products = loadProductsFromJson();
      if (filters?.category) {
        products = products.filter((p) => p.category === filters.category);
      }
      if (filters?.subcategory) {
        products = products.filter((p) => p.subcategory === filters.subcategory);
      }
      if (filters?.featured) {
        products = products.filter((p) => p.featured);
      }
      if (filters?.giftEligible) {
        products = products.filter((p) => p.giftEligible);
      }
      if (filters?.minPrice !== undefined) {
        products = products.filter((p) => p.price >= filters.minPrice!);
      }
      if (filters?.maxPrice !== undefined) {
        products = products.filter((p) => p.price <= filters.maxPrice!);
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        products = products.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      if (filters?.sort === "price-asc") {
        products = [...products].sort((a, b) => a.price - b.price);
      } else if (filters?.sort === "price-desc") {
        products = [...products].sort((a, b) => b.price - a.price);
      } else if (filters?.sort === "rating") {
        products = [...products].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
      return products;
    }
  },

  async getProduct(slug: string): Promise<Product | null> {
    try {
      return await apiClient<Product>(`/api/products/${slug}`);
    } catch {
      const products = loadProductsFromJson();
      return products.find((p) => p.slug === slug) || null;
    }
  },

  async getCategories(): Promise<Category[]> {
    try {
      return await apiClient<Category[]>("/api/categories");
    } catch {
      const products = loadProductsFromJson();
      const cats = new Map<string, Category>();
      for (const p of products) {
        if (!cats.has(p.category)) {
          cats.set(p.category, {
            slug: p.category,
            name: p.category.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
            description: "",
            image: p.images[0] || "",
          });
        }
      }
      return Array.from(cats.values());
    }
  },

  async getRelatedProducts(slug: string, limit = 4): Promise<Product[]> {
    try {
      return await apiClient<Product[]>(`/api/products/${slug}/related?limit=${limit}`);
    } catch {
      const product = await this.getProduct(slug);
      if (!product) return [];
      const products = loadProductsFromJson();
      return products
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, limit);
    }
  },
};
