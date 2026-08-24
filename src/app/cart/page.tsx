"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/utils";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "@/components/ui/Icons";
import { useState } from "react";

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, clearCart } = useCart();
  const [promoCode, setPromoCode] = useState("");
  const shipping = subtotal >= 150 ? 0 : 15;
  const tax = subtotal * 0.029;
  const total = subtotal + shipping + tax;

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <ShoppingBag size={64} className="text-gold/30 mx-auto mb-6" />
        <h1 className="text-3xl font-serif text-ivory mb-4">Your Cart is Empty</h1>
        <p className="text-ivory/50 mb-8">Discover our collection of premium chess sets and accessories.</p>
        <Link href="/shop/chess-sets" className="btn-gold rounded px-8 py-3 text-sm font-medium tracking-widest uppercase inline-block">
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-serif text-ivory mb-3">Shopping Cart</h1>
      <div className="gold-divider w-24 mb-8" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.product.id} className="flex gap-4 bg-walnut/30 rounded-lg p-4 border border-gold/5">
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-espresso flex-shrink-0">
                {item.product.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.product.images[0]} alt={item.product.title} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link href={`/product/${item.product.slug}`} className="text-ivory hover:text-gold transition-colors">
                  <h3 className="font-medium text-sm line-clamp-2">{item.product.title}</h3>
                </Link>
                <p className="text-gold text-sm mt-1">{formatPrice(item.product.price)}</p>
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex items-center border border-gold/20 rounded">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="px-2 py-1 text-ivory/60 hover:text-gold">
                      <Minus size={14} />
                    </button>
                    <span className="px-2 text-sm text-ivory min-w-[24px] text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="px-2 py-1 text-ivory/60 hover:text-gold">
                      <Plus size={14} />
                    </button>
                  </div>
                  <button onClick={() => removeItem(item.product.id)} className="text-ivory/40 hover:text-burgundy transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-ivory font-medium">{formatPrice(item.product.price * item.quantity)}</p>
              </div>
            </div>
          ))}
          <button onClick={clearCart} className="text-sm text-ivory/40 hover:text-burgundy transition-colors">
            Clear cart
          </button>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-walnut/30 rounded-lg p-6 border border-gold/10 sticky top-28">
            <h2 className="text-xl font-serif text-gold mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-ivory/60">Subtotal</span><span className="text-ivory">{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-ivory/60">Shipping</span><span className="text-ivory">{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
              <div className="flex justify-between"><span className="text-ivory/60">Tax (est.)</span><span className="text-ivory">{formatPrice(tax)}</span></div>
              <div className="gold-divider my-3" />
              <div className="flex justify-between text-lg"><span className="text-gold font-medium">Total</span><span className="text-gold font-medium">{formatPrice(total)}</span></div>
            </div>
            <div className="mt-4">
              <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Promo code" className="w-full bg-espresso border border-gold/20 rounded px-3 py-2 text-sm text-ivory placeholder:text-ivory/30" />
            </div>
            <Link href="/checkout" className="btn-gold w-full rounded py-3 text-center text-sm font-medium tracking-widest uppercase block mt-4">
              Checkout <ArrowRight size={16} className="inline ml-1" />
            </Link>
            <Link href="/shop/chess-sets" className="text-center text-sm text-ivory/60 hover:text-gold transition-colors block mt-3">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
