import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";
import PaymentBrands from "@/components/ui/PaymentBrands";

export const metadata: Metadata = {
  title: "Payment Availability",
  description: "Current payment availability at ZORVAN TRADING.",
};

export default function PaymentMethodsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Payment Availability" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Payment Availability</h1>
      <div className="gold-divider w-24 mb-8" />

      <div className="bg-walnut/30 rounded-lg p-6 border border-gold/10 space-y-4 text-ivory/70 leading-relaxed">
        <PaymentBrands />
        <p>Pay securely by Visa, Mastercard, American Express or Discover. All prices and payments are in USD. Other displayed payment logos are for reference and do not indicate an available checkout method.</p>
        <p>Your payment details are encrypted and processed securely. Our servers do not receive or store your full card number or security code.</p>
        <p>A payment authorization is not the same as settlement. Your checkout page shows the verified status of your order. For questions, contact <a className="text-gold" href="mailto:support@zorvantrading.com">support@zorvantrading.com</a>.</p>
      </div>
    </div>
  );
}
