import type { Product } from '../data/types.ts';

/** Same category first, then anything else, never the product itself. */
export function relatedProducts(products: Product[], target: Product, limit = 4): Product[] {
  const others = products.filter((p) => p.id !== target.id);
  return [
    ...others.filter((p) => p.categorySlug === target.categorySlug),
    ...others.filter((p) => p.categorySlug !== target.categorySlug),
  ].slice(0, limit);
}
