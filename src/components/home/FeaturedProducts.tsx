"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Product } from "@/types";
import { productService } from "@/services/product.service";
import ProductCard from "@/components/product/ProductCard";
import { hasProductMedia } from "@/lib/product-media";

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    productService.getProducts({ featured: true }).then((items) => setProducts(items.filter(hasProductMedia)));
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-3 text-xs tracking-[0.3em] text-gold uppercase"
        >
          Handpicked For You
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-lg text-4xl text-ivory sm:text-5xl"
        >
          Featured Collection
        </motion.h2>
        <div className="mt-6 h-px w-24 bg-gold" />
        </div>
        <a href="/shop" className="border-b border-gold/35 pb-1 text-xs tracking-[0.16em] text-gold uppercase transition-colors hover:text-bright-gold">View all pieces</a>
      </div>

      {products.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-walnut/30 rounded-lg h-96 animate-pulse border border-gold/5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.slice(0, 4).map((product, i) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
