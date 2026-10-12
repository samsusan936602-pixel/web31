"use client";

import Link from "next/link";
import {
  AmexIcon,
  ApplePayIcon,
  GooglePayIcon,
  MastercardIcon,
  PaypalIcon,
  VisaIcon,
} from "@/components/ui/PaymentIcons";

const FOOTER_SECTIONS = [
  {
    title: "Shop",
    links: [
      { href: "/shop/chess-sets", label: "Chess Sets" },
      { href: "/shop/accessories", label: "Accessories" },
      { href: "/shop/display", label: "Display & Storage" },
      { href: "/shop/strategy-games", label: "Premium Games" },
      { href: "/shop/game-room", label: "Game Room" },
      { href: "/shop/gifts", label: "Gifts" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/learn/chess-guide", label: "Chess Guide" },
      { href: "/learn/care-guide", label: "Care Guide" },
      { href: "/learn/collection-ideas", label: "Collection Ideas" },
      { href: "/about", label: "About Us" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Customer Service",
    links: [
      { href: "/contact", label: "Contact Us" },
      { href: "/track-order", label: "Track Your Order" },
      { href: "/shipping-policy", label: "Shipping Policy" },
      { href: "/return-policy", label: "Return Policy" },
      { href: "/warranty", label: "Warranty" },
      { href: "/payment-methods", label: "Payment Methods" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy-policy", label: "Privacy Policy" },
      { href: "/terms-of-service", label: "Terms of Service" },
      { href: "/cookie-policy", label: "Cookie Policy" },
      { href: "/accessibility", label: "Accessibility" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-black text-ivory/70 mt-auto">
      {/* Newsletter section */}
      <div className="border-b border-gold/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="text-2xl font-serif text-gold mb-1">Explore the ZORVAN Collection</h3>
              <p className="text-sm text-ivory/60">
                Chess sets, games and considered gifts for your collection.
              </p>
            </div>
            <p className="text-sm text-ivory/50 text-center md:text-right max-w-xs">
              Questions about a product? Contact support@zorvantrading.com.
            </p>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <span className="text-xl font-serif font-light text-ivory">ZORVAN</span>
              <span className="text-xl font-serif font-semibold text-gold-gradient">TRADING</span>
            </Link>
            <p className="text-sm text-ivory/50 leading-relaxed mb-4">
              Timeless Games. Crafted For Generations.
            </p>
            <p className="text-xs text-ivory/40">
              ZORVAN TRADING LLC<br />
              460 W 50 N STE 100<br />
              SALT LAKE CITY, UT 84101, USA<br />
              <a href="mailto:support@zorvantrading.com" className="hover:text-gold transition-colors">
                support@zorvantrading.com
              </a>
            </p>
          </div>

          {/* Footer sections */}
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h4 className="text-sm font-medium text-gold tracking-wide uppercase mb-4">
                {section.title}
              </h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ivory/60 hover:text-gold transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gold/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-ivory/40">
              © {new Date().getFullYear()} ZORVAN TRADING LLC. All rights reserved.
            </p>
            <div className="flex flex-col items-center gap-2 md:items-end">
              <Link href="/payment-methods" className="text-xs text-ivory/40 hover:text-gold transition-colors">
                Payment methods
              </Link>
              <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Payment brands shown for reference">
                {[VisaIcon, MastercardIcon, AmexIcon, PaypalIcon, ApplePayIcon, GooglePayIcon].map((Icon, index) => (
                  <span
                    key={index}
                    className="flex h-7 min-w-11 items-center justify-center rounded-sm bg-ivory px-2 shadow-sm"
                  >
                    <Icon className="h-4 w-auto" size={28} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
