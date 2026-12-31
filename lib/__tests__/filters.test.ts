import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterProducts, priceCeiling } from '../filters.ts';

const product = (over: object) => ({ price: 100, rating: 0, badges: [], inStock: true, categorySlug: 'skincare', ...over }) as never;

test('the new, bestseller and sale filters follow the product settings', () => {
  const plain = product({});
  const fresh = product({ isNewLaunch: true });
  const best = product({ isBestseller: true });
  const cheaper = product({ compareAtPrice: 150 });
  const all = [plain, fresh, best, cheaper];
  assert.deepEqual(filterProducts(all, { badge: 'new' }), [fresh]);
  assert.deepEqual(filterProducts(all, { badge: 'bestseller' }), [best]);
  assert.deepEqual(filterProducts(all, { badge: 'sale' }), [cheaper]);
});

test('the default price filter never hides an expensive product', () => {
  assert.equal(priceCeiling([product({ price: 4120 })]), 4150);
  assert.equal(priceCeiling([product({ price: 90 })]), 3500);
  assert.equal(priceCeiling([]), 3500);
});
