"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#17100c]">
      <div className="absolute inset-y-0 right-0 hidden w-[57%] lg:block">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero/hero-main.jpg')" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#17100c] via-[#17100c]/20 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#17100c]/80 via-transparent to-transparent" />
      </div>
      <div className="absolute inset-0 bg-cover bg-center opacity-30 lg:hidden" style={{ backgroundImage: "url('/images/hero/hero-main.jpg')" }} />
      <div className="absolute inset-0 bg-[#17100c]/55 lg:hidden" />

      <div className="relative z-10 mx-auto flex min-h-[680px] max-w-7xl items-center px-4 py-28 sm:px-6 lg:min-h-[760px] lg:px-8">
        <div className="max-w-2xl text-left">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6 text-xs tracking-[0.34em] text-gold uppercase sm:text-sm"
        >
          Luxury Strategy Games &amp; Accessories
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mb-1 text-5xl leading-[0.92] font-light text-ivory sm:text-6xl lg:text-8xl"
        >
          Objects for
        </motion.h1>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mb-8 text-5xl leading-[0.92] font-semibold text-gold-gradient sm:text-6xl lg:text-8xl"
        >
          a thinking life.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mb-10 max-w-xl text-base leading-relaxed text-ivory/70 sm:text-lg"
        >
          An edited collection of premium chess sets, strategy games, and display-worthy accessories — chosen for tactility, presence, and years of play.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="flex flex-col items-start gap-3 sm:flex-row sm:items-center"
        >
          <Link
            href="/shop/chess-sets"
            className="btn-gold rounded-sm px-8 py-4 text-xs font-medium tracking-[0.16em] uppercase"
          >
            Explore Collection
          </Link>
          <Link
            href="/about"
            className="rounded-sm border border-gold/30 px-8 py-4 text-xs font-medium tracking-[0.16em] text-ivory uppercase transition-all duration-300 hover:bg-gold/10"
          >
            Our Story
          </Link>
        </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-14 border-t border-gold/20 pt-4">
            <p className="text-[11px] tracking-[0.14em] text-ivory/50 uppercase">For modern collectors, deliberate players, and well-lived rooms.</p>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute right-8 bottom-8 hidden lg:block"
      >
        <div className="w-px h-12 bg-gradient-to-b from-gold/50 to-transparent" />
      </motion.div>
    </section>
  );
}
