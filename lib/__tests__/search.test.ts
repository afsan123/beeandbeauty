import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchCatalog } from '../search.ts';
import type { Product } from '../../data/types.ts';

const product = (title: string, brandName = ''): Product => ({
  id: title, slug: title, title, brandName, categorySlug: 'skincare', categoryName: 'Skincare',
  subtitle: '', shortDescription: '', description: '', howToUse: '', ingredients: '', details: {},
  price: 1, rating: 0, reviewCount: 0, badges: [], shades: [], tags: [], inStock: true,
  images: { primary: '', hover: '', gallery: [] },
});

const catalog = [product('Daily Sunscreen SPF50'), product('Moisturizing Cream', 'CeraVe')];

test('Bangla words find the English product', () => {
  assert.equal(searchCatalog(catalog, 'সানস্ক্রিন')[0].title, 'Daily Sunscreen SPF50');
  assert.equal(searchCatalog(catalog, 'ময়েশ্চারাইজার')[0].title, 'Moisturizing Cream');
});

test('a brand name finds its products', () => {
  assert.equal(searchCatalog(catalog, 'cerave')[0].title, 'Moisturizing Cream');
});
