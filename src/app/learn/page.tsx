import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Learn — Chess Guides, Care Tips & Collection Ideas",
  description: "Expert guides on choosing chess sets, maintaining wooden boards, and building your collection.",
};

const GUIDES = [
  {
    href: "/learn/chess-guide",
    title: "Chess Guide",
    description: "How to choose a chess set, rules for beginners, and opening strategies.",
    image: "/images/blog/chess-guide.jpg",
  },
  {
    href: "/learn/care-guide",
    title: "Care Guide",
    description: "How to maintain wooden chess boards and store your chess pieces.",
    image: "/images/blog/care-guide.jpg",
  },
  {
    href: "/learn/collection-ideas",
    title: "Collection Ideas",
    description: "How to display your chess collection and create a strategy room.",
    image: "/images/blog/collection-ideas.jpg",
  },
];

export default function LearnPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Learn" }]} />
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-serif text-ivory mb-3">Learn</h1>
        <p className="text-ivory/60 max-w-2xl mx-auto">
          Expert guides on choosing chess sets, maintaining your collection, and creating the perfect strategy room.
        </p>
        <div className="gold-divider w-24 mx-auto mt-6" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {GUIDES.map((guide) => (
          <Link key={guide.href} href={guide.href} className="group block">
            <div className="relative h-64 rounded-lg overflow-hidden mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={guide.image} alt={guide.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/40 to-transparent" />
            </div>
            <h2 className="text-2xl font-serif text-ivory group-hover:text-gold transition-colors mb-2">{guide.title}</h2>
            <p className="text-sm text-ivory/60">{guide.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
