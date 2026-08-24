import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Care Guide — How To Maintain Wooden Chess Boards",
  description: "Learn how to clean, maintain, and store your wooden chess boards and pieces.",
};

export default function CareGuidePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Learn", href: "/learn" }, { label: "Care Guide" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Care Guide</h1>
      <div className="gold-divider w-24 mb-8" />

      <div className="prose prose-invert max-w-none text-ivory/70 [&_h2]:text-gold [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_p]:leading-relaxed [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:text-ivory/60">
        <h2>How To Maintain Wooden Chess Boards</h2>
        <p>A quality wooden chess board can last for generations with proper care. Follow these guidelines to keep your board looking beautiful:</p>

        <h3>Daily Care</h3>
        <ul>
          <li>Wipe the board with a soft, dry microfiber cloth after each use.</li>
          <li>Avoid eating or drinking over the board.</li>
          <li>Keep the board away from direct sunlight to prevent fading.</li>
          <li>Store in a climate-controlled room — avoid extreme temperature and humidity changes.</li>
        </ul>

        <h3>Monthly Maintenance</h3>
        <ul>
          <li>Use a slightly damp cloth to remove fingerprints and dust.</li>
          <li>Dry immediately with a clean cloth.</li>
          <li>Apply a thin layer of beeswax or food-grade mineral oil every 3-6 months.</li>
          <li>Buff gently with a soft cloth to restore the natural sheen.</li>
        </ul>

        <h3>What To Avoid</h3>
        <ul>
          <li>Chemical cleaners, alcohol, or ammonia-based products.</li>
          <li>Submerging the board in water.</li>
          <li>Placing hot items on the board.</li>
          <li>Storing in damp basements or hot attics.</li>
        </ul>

        <h2>How To Store Chess Pieces</h2>
        <p>Proper storage protects your chess pieces from damage and extends their lifespan:</p>
        <ul>
          <li>Store pieces in a dedicated chess storage box with individual slots.</li>
          <li>Use velvet or felt-lined boxes to prevent scratches.</li>
          <li>Keep pieces away from direct sunlight to prevent color fading.</li>
          <li>For weighted pieces, store upright to prevent felt compression.</li>
          <li>Consider a storage case with a lid to protect from dust.</li>
        </ul>

        <h2>Caring For Marble &amp; Stone Sets</h2>
        <ul>
          <li>Clean with a damp cloth and mild soap if needed.</li>
          <li>Avoid acidic cleaners that can etch the stone surface.</li>
          <li>Dry thoroughly to prevent water spots.</li>
          <li>Handle with care — marble can chip if dropped.</li>
        </ul>

        <h2>Caring For Metal Chess Pieces</h2>
        <ul>
          <li>Wipe with a dry cloth to remove fingerprints.</li>
          <li>Use a metal polish designed for the specific metal (brass, pewter).</li>
          <li>Apply a thin coat of wax to prevent tarnishing.</li>
          <li>Store in a dry environment to prevent corrosion.</li>
        </ul>
      </div>
    </div>
  );
}
