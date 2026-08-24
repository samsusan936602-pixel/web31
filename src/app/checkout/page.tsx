import Link from "next/link";

export default function CheckoutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-gold mb-4">Preview mode</p>
      <h1 className="text-4xl font-serif text-ivory mb-4">Checkout is not yet available</h1>
      <p className="text-ivory/60 leading-relaxed max-w-xl mx-auto mb-8">
        This static storefront does not accept payment details or create live orders. Please do not enter card, bank, or wallet information here.
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3">
        <Link href="/cart" className="border border-gold/30 text-ivory hover:bg-gold/5 rounded px-6 py-3 text-sm">Return to Cart</Link>
        <Link href="/contact" className="btn-gold rounded px-6 py-3 text-sm font-medium">Contact The Royal Board</Link>
      </div>
    </div>
  );
}
