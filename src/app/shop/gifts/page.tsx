import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Chess Gifts — Luxury Gift Sets & Bundles",
  description:
    "Premium chess gift sets, bundles, and luxury gift ideas for Father's Day, anniversaries, and retirement.",
};

export default async function GiftsPage() {
  const products = await productService.getProducts({ category: "gifts" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/gifts" }, { label: "Gifts" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Chess Gifts</h1>
        <p className="text-ivory/60 max-w-2xl">
          Curated gift bundles and luxury chess sets for Father&apos;s Day, anniversaries, retirement, and Christmas.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="gifts" />
    </div>
  );
}
