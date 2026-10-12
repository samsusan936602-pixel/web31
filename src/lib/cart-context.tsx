"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { CartItem, Product } from "@/types";
import catalogue from '@/data/products.json';
import {cartKey,defaultVariant} from './cart-lines';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalItems: number;
  subtotal: number;
  addItem: (product: Product, quantity?: number, selectedVariant?: Record<string, string>) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "zorvan-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        const parsed=JSON.parse(stored);
        if(Array.isArray(parsed))setItems(parsed.flatMap(item=>{
          const product=catalogue.find(p=>p.id===item?.product?.id) as Product|undefined;
          if(!product||!Number.isInteger(item.quantity)||item.quantity<1)return [];
          return [{product,quantity:Math.min(99,item.quantity),selectedVariant:defaultVariant(product,item.selectedVariant)}];
        }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (mounted) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch {}
    }
  }, [items, mounted]);

  const addItem = useCallback(
    (product: Product, quantity = 1, selectedVariant?: Record<string, string>) => {
      setItems((prev) => {
        const selected=defaultVariant(product,selectedVariant);
        const key=cartKey({product,selectedVariant:selected});
        const existing = prev.find((item) => cartKey(item) === key);
        if (existing) {
          return prev.map((item) =>
            cartKey(item) === key
              ? { ...item, quantity: Math.min(99,item.quantity + quantity) }
              : item
          );
        }
        return [...prev, { product, quantity:Math.max(1,Math.min(99,quantity)), selectedVariant:selected }];
      });
      setIsOpen(true);
    },
    []
  );

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => cartKey(item) !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => cartKey(item) !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        cartKey(item) === productId ? { ...item, quantity:Math.min(99,Math.floor(quantity)) } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        totalItems,
        subtotal,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
