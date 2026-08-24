"use client";

import { motion } from "framer-motion";
import { Star } from "@/components/ui/Icons";

const TESTIMONIALS = [
  {
    name: "Richard M.",
    role: "Collector, New York",
    quote:
      "The craftsmanship of my walnut chess set is extraordinary. It has become the centerpiece of my study — a true heirloom piece.",
    rating: 5,
  },
  {
    name: "James T.",
    role: "Father & Grandfather, Colorado",
    quote:
      "I bought this as a retirement gift to myself. Now my grandchildren and I play every Sunday. It's more than a chess set — it's a tradition.",
    rating: 5,
  },
  {
    name: "David K.",
    role: "Interior Designer, California",
    quote:
      "I source pieces for my clients' libraries and game rooms. The Royal Board consistently delivers museum-quality sets that impress.",
    rating: 5,
  },
];

export default function Testimonials() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-walnut/20">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-gold tracking-[0.3em] text-xs uppercase mb-3"
          >
            What Our Collectors Say
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-serif text-ivory"
          >
            Trusted By Discerning Players
          </motion.h2>
          <div className="gold-divider w-24 mx-auto mt-6" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="bg-espresso/50 rounded-lg p-8 border border-gold/5"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(t.rating)].map((_, j) => (
                  <Star key={j} size={16} className="text-gold fill-gold" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-ivory/70 leading-relaxed mb-6 italic">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div>
                <p className="text-gold font-medium text-sm">{t.name}</p>
                <p className="text-ivory/40 text-xs">{t.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
