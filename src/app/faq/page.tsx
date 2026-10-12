import type { Metadata } from "next";
import Breadcrumb from "@/components/product/Breadcrumb";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers to common questions about orders, products, shipping, and returns at ZORVAN TRADING.",
};

const FAQS = [
  {
    category: "Orders",
    items: [
      { q: "How do I place an order?", a: "Add products to your cart, enter billing and US shipping details, review your USD total and select Pay. The checkout page displays your verified payment status and order reference." },
      { q: "How can I track my order?", a: "Contact support@zorvantrading.com with your order reference for shipping updates." },
      { q: "Can I modify or cancel my order?", a: "You can change your cart before payment. After payment, contact support with your order reference as soon as possible." },
      { q: "What if an item is out of stock?", a: "For product availability questions, email support@zorvantrading.com. Automated stock notifications are not yet available." },
    ],
  },
  {
    category: "Products",
    items: [
      { q: "How do I choose the right chess set?", a: "Consider the board size (tournament size is 19-21 inches), wood type (walnut and maple are popular), and piece weight. Visit our Chess Guide for detailed guidance." },
      { q: "What wood types do you offer?", a: "Our chess sets feature walnut, maple, rosewood, sheesham, ebony, and boxwood. Each wood has unique grain patterns and color characteristics." },
      { q: "How do I maintain my wooden chess board?", a: "Keep your board away from direct sunlight and extreme humidity. Use a soft microfiber cloth for cleaning. See our Care Guide for detailed instructions." },
      { q: "Do you offer custom or personalized sets?", a: "Please contact ZORVAN TRADING directly to discuss custom-order availability." },
    ],
  },
  {
    category: "Payment",
    items: [
      { q: "What payment methods do you accept?", a: "Visa, Mastercard, American Express and Discover in USD. Other displayed logos are for reference only." },
      { q: "Is my payment information secure?", a: "Your payment details are encrypted and processed securely. Our servers do not receive or store your full card number or security code." },
      { q: "Do you offer installment payments?", a: "Installment payments are not available." },
    ],
  },
  {
    category: "Shipping",
    items: [
      { q: "How much does shipping cost?", a: "Standard shipping is $5, free when your product subtotal is $70 or more. Tax charged at checkout is $0." },
      { q: "Do you ship internationally?", a: "We currently ship to US addresses only. International billing addresses require a separate US delivery address." },
      { q: "How long does delivery take?", a: "Standard shipping is estimated at 5–7 business days after processing. See our Shipping Policy." },
    ],
  },
  {
    category: "Returns",
    items: [
      { q: "What is your return policy?", a: "We offer a 7-day return policy from the date of delivery. Items must be unused and in original packaging. See our Return Policy for full details." },
      { q: "How do I start a return?", a: "Email support@zorvantrading.com within 7 days of delivery. Obtain return authorization and a shipping address before sending an item back." },
      { q: "What if my item arrives damaged?", a: "Contact support with your order reference and photos of the damage. See the Return Policy." },
    ],
  },
  {
    category: "Gifts",
    items: [
      { q: "Do you offer gift wrapping?", a: "Contact support to ask about gift wrapping before ordering." },
      { q: "Do you sell gift cards?", a: "Gift cards are not currently available." },
      { q: "Can I send a gift to someone else?", a: "Yes. Enter the recipient's US shipping address separately from your billing address." },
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
