"use client";

import { useState } from "react";

export default function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      {/* Main image */}
      <div className="relative aspect-square rounded-lg overflow-hidden bg-walnut/30 border border-gold/10">
        {images[active] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[active]} alt={alt} className="w-full h-full object-cover" />
        )}
        {!images[active] && (
          <div className="flex h-full items-center justify-center px-8 text-center">
            <p className="text-sm leading-relaxed text-ivory/50">Photography for this piece is being curated. Contact our concierge for details.</p>
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.slice(0, 5).map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`aspect-square rounded overflow-hidden border-2 transition-all ${
                active === i ? "border-gold" : "border-gold/10 hover:border-gold/30"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={`${alt} ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
