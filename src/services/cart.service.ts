import type { CartItem } from "@/types";
import { apiClient } from "./api-client";

export const cartService = {
  async getCart(): Promise<CartItem[]> {
    try {
      return await apiClient<CartItem[]>("/api/cart");
    } catch {
      return [];
    }
  },

  async addToCart(productId: string, quantity: number, selectedVariant?: Record<string, string>): Promise<void> {
    try {
      await apiClient("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity, selectedVariant }),
      });
    } catch {
      // Mock mode — handled by context
    }
  },

  async updateQuantity(itemId: string, quantity: number): Promise<void> {
    try {
      await apiClient(`/api/cart/items/${itemId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      });
    } catch {
      // Mock mode
    }
  },

  async removeFromCart(itemId: string): Promise<void> {
    try {
      await apiClient(`/api/cart/items/${itemId}`, { method: "DELETE" });
    } catch {
      // Mock mode
    }
  },

  async clearCart(): Promise<void> {
    try {
      await apiClient("/api/cart", { method: "DELETE" });
    } catch {
      // Mock mode
    }
  },
};
