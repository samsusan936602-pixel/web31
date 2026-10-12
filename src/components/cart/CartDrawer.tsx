"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X, ShoppingBag, Plus, Minus, Trash2 } from "@/components/ui/Icons";
import Link from "next/link";
import { cartKey } from "@/lib/cart-lines";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, totalItems } = useCart();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-espresso z-[70] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gold/10">
              <h2 className="text-xl font-serif text-gold">
                Your Cart ({totalItems})
              </h2>
              <button
                onClick={closeCart}
                className="text-ivory/60 hover:text-gold transition-colors"
                aria-label="Close cart"
              >
                <X size={24} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <ShoppingBag size={48} className="text-gold/30 mb-4" />
                  <p className="text-ivory/50 mb-4">Your cart is empty</p>
                  <Link
                    href="/shop/chess-sets"
                    onClick={closeCart}
                    className="btn-gold rounded px-6 py-2 text-sm font-medium"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={cartKey(item)}
                      className="flex gap-4 border-b border-gold/5 pb-4"
                    >
                      {/* Image */}
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-walnut/50 flex-shrink-0">
                        {item.product.images[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.product.images[0]}
                            alt={item.product.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/product/${item.product.slug}`}
                          onClick={closeCart}
                          className="text-sm text-ivory hover:text-gold transition-colors line-clamp-2"
                        >
                          {item.product.title}
                        </Link>
                        <p className="text-gold text-sm font-medium mt-1">
                          {formatPrice(item.product.price)}
                        </p>

                        {/* Quantity */}
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex items-center border border-gold/20 rounded">
                            <button
                              onClick={() => updateQuantity(cartKey(item), item.quantity - 1)}
                              className="px-2 py-1 text-ivory/60 hover:text-gold transition-colors"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="px-2 text-sm text-ivory min-w-[24px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(cartKey(item), item.quantity + 1)}
                              className="px-2 py-1 text-ivory/60 hover:text-gold transition-colors"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <button
                            onClick={() => removeItem(cartKey(item))}
                            className="text-ivory/40 hover:text-burgundy transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right">
                        <p className="text-sm text-ivory font-medium">
                          {formatPrice(item.product.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-gold/10 px-6 py-5 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-ivory/60">Subtotal</span>
                  <span className="text-gold font-medium text-lg">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-ivory/40">
                  Shipping and taxes calculated at checkout.
                </p>
                <a
                  href="/checkout"
                  onClick={closeCart}
                  className="btn-gold w-full rounded py-3 text-center text-sm font-medium tracking-wide block"
                >
                  Proceed to Checkout
                </a>
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="text-center text-sm text-ivory/60 hover:text-gold transition-colors block"
                >
                  View Full Cart
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
