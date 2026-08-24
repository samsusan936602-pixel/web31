import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Premium Strategy Games — Backgammon, Go & More",
  description:
    "Luxury backgammon sets, Go boards, mahjong sets, and abstract strategy games. Premium wooden game collections.",
};

export default async function StrategyGamesPage() {
  const products = await productService.getProducts({ category: "strategy-games" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/strategy-games" }, { label: "Strategy Games" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Premium Strategy Games</h1>
        <p className="text-ivory/60 max-w-2xl">
          Backgammon, Go, mahjong, and abstract strategy games crafted from premium materials.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="strategy-games" />
    </div>
  );
}
