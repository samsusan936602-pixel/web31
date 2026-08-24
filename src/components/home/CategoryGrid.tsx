"use client";

import { motion } from "framer-motion";
import Link from "next/link";

const CATEGORIES = [
  {
    href: "/shop/chess-sets",
    title: "Chess Sets",
    description: "Handcrafted wooden & luxury chess sets",
    image: "/images/categories/chess-sets.jpg",
  },
  {
    href: "/shop/accessories",
    title: "Accessories",
    description: "Storage, care kits & chess clocks",
    image: "/images/categories/accessories.jpg",
  },
  {
    href: "/shop/display",
    title: "Display & Storage",
    description: "Showcase your collection in style",
    image: "/images/categories/display.jpg",
  },
  {
    href: "/shop/game-room",
    title: "Game Room",
    description: "Create your strategy room",
    image: "/images/categories/game-room.jpg",
  },
];

export default function CategoryGrid() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-gold tracking-[0.3em] text-xs uppercase mb-3"
        >
          Explore Our Collection
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-4xl font-serif text-ivory"
        >
          Curated For The Discerning Player
        </motion.h2>
        <div className="gold-divider w-24 mx-auto mt-6" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {CATEGORIES.map((cat, i) => (
          <motion.div
            key={cat.href}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <Link href={cat.href} className="group block relative overflow-hidden rounded-lg h-80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cat.image}
                alt={cat.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/40 to-transparent" />
              <div className="absolute inset-0 border border-gold/0 group-hover:border-gold/30 rounded-lg transition-all duration-500" />

              {/* Content */}
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h3 className="text-2xl font-serif text-ivory mb-1 group-hover:text-gold transition-colors">
                  {cat.title}
                </h3>
                <p className="text-sm text-ivory/60 mb-3">{cat.description}</p>
                <span className="text-xs text-gold tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Shop Now →
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
