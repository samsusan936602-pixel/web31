import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Premium Chess Sets — Handcrafted Wooden & Luxury Sets",
  description:
    "Discover handcrafted wooden chess sets, luxury marble boards, and artisan chess pieces. Walnut, maple, and tournament-size sets for collectors.",
};

export default async function ChessSetsPage() {
  const products = await productService.getProducts({ category: "chess-sets" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/chess-sets" }, { label: "Chess Sets" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Premium Chess Sets</h1>
        <p className="text-ivory/60 max-w-2xl">
          Handcrafted wooden chess sets, luxury marble boards, and artisan pieces for the discerning collector.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="chess-sets" />
    </div>
  );
}
