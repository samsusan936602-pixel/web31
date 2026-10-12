import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About ZORVAN TRADING",
  description: "Our story — crafting timeless games for modern collectors from ZORVAN TRADING LLC.",
};

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "About" }]} />

      <div className="text-center mb-12">
        <h1 className="text-5xl font-serif text-ivory mb-4">Our Story</h1>
        <p className="text-gold tracking-[0.3em] text-xs uppercase">Timeless Games. Crafted For Generations.</p>
        <div className="gold-divider w-24 mx-auto mt-6" />
      </div>

      {/* Image */}
      <div className="relative h-[400px] rounded-lg overflow-hidden mb-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/about/workshop.jpg" alt="ZORVAN TRADING workshop" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/60 to-transparent" />
      </div>

      <div className="prose prose-invert max-w-none text-ivory/70 [&_h2]:text-gold [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_p]:leading-relaxed [&_p]:mb-4">
        <h2>The Beginning</h2>
        <p>
          ZORVAN TRADING LLC is a Salt Lake City, Utah-based company, registered on September 10, 2026.
          We curate chess sets, strategy games and accessories for collectors, enthusiasts and families who value thoughtful design.
        </p>

        <h2>Our Philosophy</h2>
        <p>
          We believe a chess set is more than a game — it is a centerpiece, a conversation starter, and a family
          heirloom. Every piece in our collection is selected for its quality materials, artisan construction,
          and timeless design. From hand-turned wooden chess pieces to marble tournament sets, we source only
          the finest games for the modern collector.
        </p>

        <h2>Craftsmanship</h2>
        <p>
          We partner with skilled artisans who share our commitment to quality. Each chess set is crafted from
          premium materials — walnut, maple, rosewood, marble, and brass — using techniques refined over
          generations. Our pieces are weighted, felted, and finished to museum-quality standards.
        </p>

        <h2>For The Modern Collector</h2>
        <p>
          Whether you are building a collection, creating a strategy room, or searching for the perfect gift,
          ZORVAN TRADING offers curated selections that combine functionality with aesthetic excellence.
          Our customers are discerning adults who appreciate fine craftsmanship and timeless design.
        </p>

        <h2>Our Commitment</h2>
        <p>
          Based in Salt Lake City, Utah and serving collectors worldwide, we are committed to exceptional customer service,
          transparent policies, and products that stand the test of time. Every order is carefully inspected
          before shipping, and we stand behind our products with a comprehensive warranty.
        </p>
      </div>

      <div className="mt-12 text-center">
        <Link href="/shop/chess-sets" className="btn-gold rounded px-10 py-4 text-sm font-medium tracking-widest uppercase inline-block">
          Explore Collection
        </Link>
      </div>
    </div>
  );
}
