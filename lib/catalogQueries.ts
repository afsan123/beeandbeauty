import type { Product } from '../data/types.ts';

/** Same category first, then anything else, never the product itself. */
export function relatedProducts(products: Product[], target: Product, limit = 4): Product[] {
  const others = products.filter((p) => p.id !== target.id);
  return [
    ...others.filter((p) => p.categorySlug === target.categorySlug),
    ...others.filter((p) => p.categorySlug !== target.categorySlug),
  ].slice(0, limit);
}

/**
 * Home page safety net: the curated rails (new launches, brand picks, under ৳499)
 * each hide when empty, so this keeps products on the page when all of them do.
 */
export function homeFallbackProducts(products: Product[], limit = 8): Product[] {
  if (products.some((p) => p.isNewLaunch || p.brandName || p.price <= 499)) return [];
  return [...products].sort((a, b) => Number(b.inStock) - Number(a.inStock)).slice(0, limit);
}
