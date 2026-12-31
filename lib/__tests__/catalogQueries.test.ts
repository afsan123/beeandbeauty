import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { homeFallbackProducts } from '../catalogQueries.ts';
import type { Product } from '../../data/types.ts';

const product = (id: number, extra: Partial<Product> = {}) =>
  ({ id: `p${id}`, price: 900, inStock: true, isNewLaunch: false, ...extra }) as Product;
const ids = (list: Product[]) => list.map((p) => p.id);

describe('home page fallback rail', () => {
  it('shows up to 8 products, in stock first, when no other rail has any', () => {
    const products = [product(0, { inStock: false }), ...Array.from({ length: 9 }, (_, i) => product(i + 1))];
    assert.deepEqual(ids(homeFallbackProducts(products)), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']);
  });

  it('stays hidden when another product rail already renders', () => {
    for (const extra of [{ isNewLaunch: true }, { brandName: 'COSRX' }, { price: 499 }]) {
      assert.deepEqual(homeFallbackProducts([product(1), product(2, extra)]), []);
    }
  });

  it('is empty for an empty catalog', () => {
    assert.deepEqual(homeFallbackProducts([]), []);
  });
});
