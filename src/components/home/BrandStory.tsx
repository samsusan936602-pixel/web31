"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function BrandStory() {
  return (
    <section className="overflow-hidden py-20 px-4 sm:px-6 lg:px-8 bg-walnut/30">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Image */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative h-[500px] rounded-lg overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/lifestyle/brand-story.jpg"
            alt="Luxury study room with chess board"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/50 to-transparent" />
        </motion.div>

        {/* Text */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <p className="text-gold tracking-[0.3em] text-xs uppercase mb-4">
            Our Heritage
          </p>
          <h2 className="text-4xl font-serif text-ivory mb-6 leading-tight">
            Timeless Games.<br />
            <span className="text-gold-gradient">Crafted For Generations.</span>
          </h2>
          <p className="text-ivory/70 leading-relaxed mb-4">
            Born from a passion for strategy and a reverence for craftsmanship, ZORVAN TRADING
            curates premium chess sets and collectible games for those who appreciate the finer
            things in life.
          </p>
          <p className="text-ivory/60 leading-relaxed mb-8">
            Each piece in our collection is selected for its quality materials, artisan
            construction, and timeless design. From hand-turned wooden chess pieces to marble
            tournament sets, we source only the finest games for the modern collector.
          </p>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 text-gold hover:text-bright-gold transition-colors text-sm tracking-widest uppercase border-b border-gold/30 pb-1"
          >
            Discover Our Story →
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
