import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Chess Display & Storage — Showcase Your Collection",
  description:
    "Display stands, acrylic covers, and wall mounts for chess boards. Showcase your collection in style.",
};

export default async function DisplayPage() {
  const products = await productService.getProducts({ category: "display" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/display" }, { label: "Display" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Display &amp; Storage</h1>
        <p className="text-ivory/60 max-w-2xl">
          Showcase your chess collection with elegant display stands, wall mounts, and collector cases.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="display" />
    </div>
  );
}
