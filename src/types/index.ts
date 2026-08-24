export interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  sourceUrl: string;
  sourceSite: string;
  specifications: {
    material?: string;
    dimensions?: string;
    weight?: string;
    color?: string;
    woodType?: string;
    pieceCount?: number;
  };
  variants?: {
    name: string;
    options: string[];
  }[];
  rating?: number;
  reviewCount?: number;
  tags: string[];
  featured?: boolean;
  giftEligible?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: Record<string, string>;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
}

export interface Address {
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone?: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  shippingAddress: Address;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: "pending" | "confirmed" | "shipped" | "delivered";
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  image: string;
  subcategories?: {
    slug: string;
    name: string;
  }[];
}
