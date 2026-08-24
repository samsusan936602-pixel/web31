"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function GiftSection() {
  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{
          backgroundImage:
            "url('/images/lifestyle/gift-bg.jpg')",
        }}
      />
      <div className="absolute inset-0 bg-espresso/80" />

      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-gold tracking-[0.3em] text-xs uppercase mb-4"
        >
          The Perfect Gift
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-5xl font-serif text-ivory mb-6"
        >
          A Gift That Spans Generations
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-lg text-ivory/70 mb-8 leading-relaxed"
        >
          Whether for Father&apos;s Day, an anniversary, or retirement, a handcrafted chess set
          is more than a gift — it&apos;s a tradition. Explore our curated gift bundles.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <Link
            href="/shop/gifts"
            className="btn-gold rounded px-10 py-4 text-sm font-medium tracking-widest uppercase"
          >
            Shop Gifts
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
