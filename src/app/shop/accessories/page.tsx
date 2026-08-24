import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Chess Accessories — Storage, Care & Clocks",
  description:
    "Premium chess storage cases, board care kits, and tournament chess clocks. Protect and maintain your collection.",
};

export default async function AccessoriesPage() {
  const products = await productService.getProducts({ category: "accessories" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/accessories" }, { label: "Accessories" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Chess Accessories</h1>
        <p className="text-ivory/60 max-w-2xl">
          Storage cases, board care kits, and chess clocks to protect and enhance your collection.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="accessories" />
    </div>
  );
}
