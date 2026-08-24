"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, Menu, X, Search, User } from "@/components/ui/Icons";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop/chess-sets", label: "Chess Sets" },
  { href: "/shop/strategy-games", label: "Premium Games" },
  { href: "/shop/accessories", label: "Accessories" },
  { href: "/shop/display", label: "Display" },
  { href: "/shop/game-room", label: "Game Room" },
  { href: "/shop/gifts", label: "Gifts" },
  { href: "/learn", label: "Learn" },
  { href: "/about", label: "About" },
];

export default function Header() {
  const { totalItems, openCart } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    handler();
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-black text-ivory/80 text-xs tracking-widest uppercase text-center py-2 px-4">
        Free Shipping on Orders Over $150 — Handcrafted For Generations
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-500",
          scrolled
            ? "bg-espresso/95 backdrop-blur-md shadow-lg shadow-black/30"
            : "bg-espresso/60 backdrop-blur-sm"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Mobile menu button */}
            <button
              className="lg:hidden text-ivory hover:text-gold transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menu"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-2 group"
            >
              <span className="text-2xl font-serif font-light tracking-wide text-ivory group-hover:text-gold transition-colors">
                The Royal
              </span>
              <span className="text-2xl font-serif font-semibold tracking-wide text-gold-gradient">
                Board
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-8">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm tracking-wide text-ivory/80 hover:text-gold transition-colors relative group"
                >
                  {link.label}
                  <span className="absolute -bottom-1 left-0 w-0 h-px bg-gold group-hover:w-full transition-all duration-300" />
                </Link>
              ))}
            </nav>

            {/* Right icons */}
            <div className="flex items-center gap-4">
              <Link
                href="/search"
                className="text-ivory/80 hover:text-gold transition-colors hidden sm:block"
                aria-label="Search"
              >
                <Search size={20} />
              </Link>
              <Link
                href="/auth/login"
                className="text-ivory/80 hover:text-gold transition-colors hidden sm:block"
                aria-label="Account"
              >
                <User size={20} />
              </Link>
              <button
                onClick={openCart}
                className="relative text-ivory/80 hover:text-gold transition-colors"
                aria-label="Cart"
              >
                <ShoppingBag size={22} />
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-gold text-black text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <nav className="lg:hidden bg-espresso border-t border-gold/10 px-4 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block py-3 text-ivory/80 hover:text-gold transition-colors text-sm tracking-wide border-b border-gold/5"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/search"
              className="block py-3 text-ivory/80 hover:text-gold transition-colors text-sm tracking-wide border-b border-gold/5"
              onClick={() => setMobileOpen(false)}
            >
              Search
            </Link>
            <Link
              href="/auth/login"
              className="block py-3 text-ivory/80 hover:text-gold transition-colors text-sm tracking-wide"
              onClick={() => setMobileOpen(false)}
            >
              Account
            </Link>
          </nav>
        )}
      </header>
    </>
  );
}
