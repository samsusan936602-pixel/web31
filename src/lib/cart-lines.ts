import type { CartItem, Product } from '../types/index.ts';
export function defaultVariant(product:Product,choice:Record<string,string>={}) {
  return Object.fromEntries((product.variants||[]).map(v=>[v.name,v.options.includes(choice[v.name])?choice[v.name]:v.options[0]]));
}
export function cartKey(item:Pick<CartItem,'product'|'selectedVariant'>) {
  const variant=defaultVariant(item.product,item.selectedVariant);
  return `${item.product.id}:${JSON.stringify(Object.entries(variant).sort(([a],[b])=>a.localeCompare(b)))}`;
}
