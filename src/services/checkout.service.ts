import type { Order, CartItem, Address } from "@/types";
import { apiClient } from "./api-client";

export interface CheckoutData {
  items: CartItem[];
  shippingAddress: Address;
  email: string;
  paymentMethod: string;
}

export const checkoutService = {
  async createOrder(data: CheckoutData): Promise<Order> {
    try {
      return await apiClient<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify(data),
      });
    } catch {
      // Mock mode
      const subtotal = data.items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      );
      const shipping = subtotal >= 150 ? 0 : 15;
      const tax = subtotal * 0.029;
      return {
        id: `RB-${Date.now()}`,
        items: data.items,
        shippingAddress: data.shippingAddress,
        subtotal,
        shipping,
        tax: Math.round(tax * 100) / 100,
        total: Math.round((subtotal + shipping + tax) * 100) / 100,
        status: "confirmed",
        createdAt: new Date().toISOString(),
      };
    }
  },

  async calculateShipping(address: Partial<Address>, subtotal: number): Promise<number> {
    try {
      return await apiClient<number>("/api/shipping/calculate", {
        method: "POST",
        body: JSON.stringify({ address, subtotal }),
      });
    } catch {
      if (subtotal >= 150) return 0;
      return 15;
    }
  },

  async getOrder(orderId: string): Promise<Order | null> {
    try {
      return await apiClient<Order>(`/api/orders/${orderId}`);
    } catch {
      return null;
    }
  },
};
