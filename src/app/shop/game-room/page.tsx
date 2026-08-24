import type { Metadata } from "next";
import { productService } from "@/services/product.service";
import ProductFilters from "@/components/product/ProductFilters";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Game Room — Create Your Strategy Room",
  description:
    "Chess table accessories, game storage, drawer organizers, and decor. Build the ultimate strategy room.",
};

export default async function GameRoomPage() {
  const products = await productService.getProducts({ category: "game-room" });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop/game-room" }, { label: "Game Room" }]} />
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-ivory mb-3">Game Room</h1>
        <p className="text-ivory/60 max-w-2xl">
          Create your strategy room with table accessories, storage solutions, and curated decor.
        </p>
        <div className="gold-divider w-24 mt-6" />
      </div>
      <ProductFilters products={products} category="game-room" />
    </div>
  );
}
