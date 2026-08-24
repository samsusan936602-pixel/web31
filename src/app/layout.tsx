import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { AuthProvider } from "@/lib/auth-context";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/cart/CartDrawer";

export const metadata: Metadata = {
  title: {
    default: "The Royal Board — Timeless Games. Crafted For Generations.",
    template: "%s | The Royal Board",
  },
  description:
    "Premium chess sets, accessories, and collectible strategy games for modern collectors. Handcrafted wooden chess boards, luxury storage, and display pieces.",
  keywords: [
    "luxury chess set",
    "premium chess board",
    "wooden chess set",
    "chess storage",
    "chess display",
    "strategy games",
    "chess gift",
    "collector chess",
  ],
  metadataBase: new URL("https://theroyalboard.com"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://theroyalboard.com",
    siteName: "The Royal Board",
    title: "The Royal Board — Timeless Games. Crafted For Generations.",
    description:
      "Premium chess sets, accessories, and collectible strategy games for modern collectors.",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Royal Board",
    description:
      "Premium chess sets, accessories, and collectible strategy games for modern collectors.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-espresso text-ivory">
        <AuthProvider>
          <CartProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
