import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Chess Guide — How To Choose A Chess Set",
  description: "Expert guide on choosing chess sets, chess rules for beginners, and opening strategies.",
};

export default function ChessGuidePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Learn", href: "/learn" }, { label: "Chess Guide" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Chess Guide</h1>
      <div className="gold-divider w-24 mb-8" />

      <div className="prose prose-invert max-w-none text-ivory/70 [&_h2]:text-gold [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_p]:leading-relaxed [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:text-ivory/60 [&_h3]:text-bright-gold [&_h3]:font-serif [&_h3]:text-lg [&_h3]:mt-6 [&_h3]:mb-2">
        <h2>How To Choose A Chess Set</h2>
        <p>Choosing the right chess set depends on your needs — whether for casual play, display, tournament use, or as a gift. Here are the key factors to consider:</p>

        <h3>Board Size</h3>
        <ul>
          <li><strong>Tournament size:</strong> 19-21 inches with 2-inch squares — standard for competitive play.</li>
          <li><strong>Standard size:</strong> 15-18 inches — ideal for home and casual play.</li>
          <li><strong>Travel size:</strong> 8-12 inches — folding boards for on-the-go play.</li>
        </ul>

        <h3>Wood Types</h3>
        <ul>
          <li><strong>Walnut:</strong> Rich dark brown grain, durable, and classic.</li>
          <li><strong>Maple:</strong> Light, smooth, and contrasts beautifully with dark pieces.</li>
          <li><strong>Rosewood:</strong> Deep reddish-brown with distinctive grain patterns.</li>
          <li><strong>Sheesham:</strong> Affordable, durable, and naturally golden-brown.</li>
          <li><strong>Ebony:</strong> Premium black wood, heavy and luxurious.</li>
        </ul>

        <h3>Piece Weight</h3>
        <p>Heavier pieces feel more substantial and stable. Look for weighted pieces with felt bottoms for smooth movement and board protection.</p>

        <h2>Chess Rules For Beginners</h2>
        <p>Chess is played on an 8x8 board with 64 squares. Each player begins with 16 pieces: 1 king, 1 queen, 2 rooks, 2 bishops, 2 knights, and 8 pawns.</p>

        <h3>Piece Movement</h3>
        <ul>
          <li><strong>King:</strong> One square in any direction.</li>
          <li><strong>Queen:</strong> Any number of squares in any direction.</li>
          <li><strong>Rook:</strong> Any number of squares horizontally or vertically.</li>
          <li><strong>Bishop:</strong> Any number of squares diagonally.</li>
          <li><strong>Knight:</strong> L-shape — two squares one direction, one square perpendicular.</li>
          <li><strong>Pawn:</strong> Forward one square (two on first move), captures diagonally.</li>
        </ul>

        <h3>Special Moves</h3>
        <ul>
          <li><strong>Castling:</strong> King and rook move simultaneously for safety.</li>
          <li><strong>En Passant:</strong> Special pawn capture.</li>
          <li><strong>Promotion:</strong> Pawn becomes any piece (usually queen) upon reaching the opposite end.</li>
        </ul>

        <h2>Chess Opening Guide</h2>
        <p>A strong opening sets the foundation for the middlegame. Here are three classic openings every player should know:</p>

        <h3>1. The Italian Game (1. e4 e5 2. Nf3 Nc6 3. Bc4)</h3>
        <p>A classic opening that develops pieces quickly and aims for rapid control of the center. Ideal for beginners.</p>

        <h3>2. The Sicilian Defense (1. e4 c5)</h3>
        <p>The most popular response to 1. e4 at the master level. Creates an asymmetric, dynamic position.</p>

        <h3>3. The Queen&apos;s Gambit (1. d4 d5 2. c4)</h3>
        <p>A strategic opening that offers a pawn for central control. Seen in the famous Netflix series.</p>

        <h2>How To Improve Chess Skills</h2>
        <ul>
          <li>Play regularly — practice is the best teacher.</li>
          <li>Study classic games by masters like Kasparov, Fischer, and Carlsen.</li>
          <li>Solve tactical puzzles daily.</li>
          <li>Learn basic endgame techniques (king and pawn, rook endgames).</li>
          <li>Analyze your games to identify mistakes.</li>
          <li>Join a chess club or play online.</li>
        </ul>
      </div>
    </div>
  );
}
