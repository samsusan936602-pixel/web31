import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Payment Availability",
  description: "Current payment availability at The Royal Board.",
};

export default function PaymentMethodsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Payment Availability" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Payment Availability</h1>
      <div className="gold-divider w-24 mb-8" />

      <div className="bg-walnut/30 rounded-lg p-6 border border-gold/10 space-y-4 text-ivory/70 leading-relaxed">
        <p>The Royal Board storefront is currently in preview mode. Live checkout and payment acceptance are not yet enabled.</p>
        <p>Do not enter payment-card, bank, or wallet details on this site. No payment processor is connected and no transaction will be created.</p>
        <p>When checkout is launched, this page will list only the payment methods that are actually available and the processors that handle them.</p>
      </div>
    </div>
  );
}
