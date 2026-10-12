"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Lifestyle() {
  return (
    <section className="overflow-hidden py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Text */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="order-2 lg:order-1"
        >
          <p className="text-gold tracking-[0.3em] text-xs uppercase mb-4">
            Create Your Space
          </p>
          <h2 className="text-4xl font-serif text-ivory mb-6 leading-tight">
            Build Your<br />
            <span className="text-gold-gradient">Strategy Room</span>
          </h2>
          <p className="text-ivory/70 leading-relaxed mb-4">
            Transform your study, office, or library into a refined game room. From chess table
            accessories to wall displays, we help you create a space worthy of your collection.
          </p>
          <p className="text-ivory/60 leading-relaxed mb-8">
            Discover display stands, storage solutions, and decor that elevate the art of play.
          </p>
          <Link
            href="/shop/game-room"
            className="inline-flex items-center gap-2 text-gold hover:text-bright-gold transition-colors text-sm tracking-widest uppercase border-b border-gold/30 pb-1"
          >
            Explore Game Room →
          </Link>
        </motion.div>

        {/* Image */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="order-1 lg:order-2 relative h-[500px] rounded-lg overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/lifestyle/game-room.jpg"
            alt="Luxury game room with chess board"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-espresso/30" />
        </motion.div>
      </div>
    </section>
  );
}
