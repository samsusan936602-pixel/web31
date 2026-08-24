import Link from "next/link";

const PROOF_POINTS = [
  ["Selected with intent", "A focused edit of chess sets, game-room objects, and care essentials."],
  ["Photography you can trust", "Every displayed product image is stored locally and matched to its listing."],
  ["Collector-ready service", "Secure payment options and a straightforward 7-day return window."],
];

export default function CollectionProof() {
  return (
    <section className="border-y border-gold/10 bg-[#21140e] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-7 md:grid-cols-[1.1fr_2fr] md:items-center">
        <div>
          <p className="text-xs tracking-[0.22em] text-gold uppercase">The Royal standard</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ivory/60">Less catalogue noise. More considered pieces for the way you play and display.</p>
          <Link href="/about" className="mt-4 inline-block border-b border-gold/40 pb-1 text-xs tracking-[0.14em] text-gold uppercase transition-colors hover:text-bright-gold">Why The Royal Board</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {PROOF_POINTS.map(([title, copy], index) => (
            <div key={title} className="border-l border-gold/25 pl-4">
              <span className="text-xs text-gold/70">0{index + 1}</span>
              <h2 className="mt-1 text-xl text-ivory">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ivory/50">{copy}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
