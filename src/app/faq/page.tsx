import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers to common questions about orders, products, shipping, and returns at The Royal Board.",
};

const FAQS = [
  {
    category: "Orders",
    items: [
      { q: "How do I place an order?", a: "The current storefront is a preview and does not accept live orders. Checkout will open only after verified payment and fulfillment services are connected." },
      { q: "How can I track my order?", a: "Live order tracking is not available in the current preview. Tracking information will be available after live fulfillment is launched." },
      { q: "Can I modify or cancel my order?", a: "No live orders are created by this preview. Future order-support terms will be published with the live checkout service." },
      { q: "What if an item is out of stock?", a: "Back-in-stock notifications are not active in the current preview." },
    ],
  },
  {
    category: "Products",
    items: [
      { q: "How do I choose the right chess set?", a: "Consider the board size (tournament size is 19-21 inches), wood type (walnut and maple are popular), and piece weight. Visit our Chess Guide for detailed guidance." },
      { q: "What wood types do you offer?", a: "Our chess sets feature walnut, maple, rosewood, sheesham, ebony, and boxwood. Each wood has unique grain patterns and color characteristics." },
      { q: "How do I maintain my wooden chess board?", a: "Keep your board away from direct sunlight and extreme humidity. Use a soft microfiber cloth for cleaning. See our Care Guide for detailed instructions." },
      { q: "Do you offer custom or personalized sets?", a: "Please contact The Royal Board directly to discuss custom-order availability." },
    ],
  },
  {
    category: "Payment",
    items: [
      { q: "What payment methods do you accept?", a: "Payment acceptance is not enabled in this preview. Do not enter payment details on the site." },
      { q: "Is my payment information secure?", a: "No payment processor is connected in the current preview, so the site must not be used to submit payment information." },
      { q: "Do you offer installment payments?", a: "Installment payments are not available." },
    ],
  },
  {
    category: "Shipping",
    items: [
      { q: "How much does shipping cost?", a: "Shipping is not currently available because live ordering is disabled. Intended terms are documented in the Shipping Policy and will be confirmed before launch." },
      { q: "Do you ship internationally?", a: "International shipping is not currently available in the preview." },
      { q: "How long does delivery take?", a: "Delivery estimates will be published with live fulfillment." },
    ],
  },
  {
    category: "Returns",
    items: [
      { q: "What is your return policy?", a: "We offer a 7-day return policy from the date of delivery. Items must be unused and in original packaging. See our Return Policy for full details." },
      { q: "How do I start a return?", a: "For future live orders, email returns@theroyalboard.com within 7 days of delivery. The current preview does not create orders." },
      { q: "What if my item arrives damaged?", a: "Future live-order support details are set out in the Return Policy." },
    ],
  },
  {
    category: "Gifts",
    items: [
      { q: "Do you offer gift wrapping?", a: "Gift options will be confirmed when live checkout is available." },
      { q: "Do you sell gift cards?", a: "Gift cards are not currently available." },
      { q: "Can I send a gift to someone else?", a: "Gift delivery will be available only after checkout and fulfillment services launch." },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Frequently Asked Questions</h1>
      <div className="gold-divider w-24 mb-8" />

      {FAQS.map((section) => (
        <div key={section.category} className="mb-8">
          <h2 className="text-xl font-serif text-gold mb-4">{section.category}</h2>
          <div className="space-y-4">
            {section.items.map((item) => (
              <details key={item.q} className="bg-walnut/30 rounded-lg p-4 border border-gold/5 group">
                <summary className="cursor-pointer text-ivory font-medium text-sm flex items-center justify-between">
                  {item.q}
                  <span className="text-gold transition-transform group-open:rotate-180">▼</span>
                </summary>
                <p className="text-ivory/60 text-sm mt-3 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
