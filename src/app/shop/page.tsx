import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "The Collection — The Royal Board",
  description: "Browse our photographed selection of premium chess sets, accessories, and collectible games.",
};

export default async function ShopPage() {
  const products = await productService.getProducts();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">The Collection</h1>
        <p className="text-ivory/60 max-w-2xl">
          A photographed selection of premium chess sets, accessories, and collectible games.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} />
    </div>
  );
}
