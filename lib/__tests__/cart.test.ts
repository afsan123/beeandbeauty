import test from 'node:test';
import assert from 'node:assert';
import {
  addLineItem,
  calculateItemCount,
  calculateSubtotal,
  removeLineItem,
  updateLineItemQuantity,
} from '../cart.ts';
import type { CartItem } from '../../data/types.ts';

const mockItems: CartItem[] = [
  {
    id: 'prod-1-shade-01',
    productId: 'prod-1',
    productSlug: 'velvet-matte-lipstick',
    title: 'Velvet Matte Lipstick',
    categoryName: 'Lips',
    price: 450,
    compareAtPrice: 600,
    quantity: 2,
    image: '/images/lipstick.jpg',
  },
  {
    id: 'prod-2-shade-02',
    productId: 'prod-2',
    productSlug: 'feather-foundation',
    title: 'Feather Foundation',
    categoryName: 'Face',
    price: 800,
    compareAtPrice: 1000,
    quantity: 1,
    image: '/images/foundation.jpg',
  },
];

test('calculateSubtotal sums up item prices multiplied by quantity', () => {
  // 450 * 2 + 800 * 1 = 900 + 800 = 1700
  assert.strictEqual(calculateSubtotal(mockItems), 1700);
});

test('calculateItemCount sums total unit count', () => {
  assert.strictEqual(calculateItemCount(mockItems), 3);
});

test('addLineItem adds new items and increments existing ones', () => {
  const itemToAdd: CartItem = {
    id: 'prod-3-shade-01',
    productId: 'prod-3',
    productSlug: 'kohl-kajal',
    title: 'Kohl Kajal',
    categoryName: 'Eyes',
    price: 250,
    quantity: 1,
    image: '/images/kohl.jpg',
  };

  const added = addLineItem(mockItems, itemToAdd);
  assert.strictEqual(added.length, 3);
  assert.strictEqual(added[2].id, 'prod-3-shade-01');

  // Incrementing existing item
  const incremented = addLineItem(added, { ...itemToAdd, quantity: 2 });
  assert.strictEqual(incremented.length, 3);
  assert.strictEqual(incremented[2].quantity, 3);
});

test('updateLineItemQuantity updates or removes item when quantity is 0', () => {
  const updated = updateLineItemQuantity(mockItems, 'prod-1-shade-01', 5);
  assert.strictEqual(updated[0].quantity, 5);

  const zeroed = updateLineItemQuantity(mockItems, 'prod-1-shade-01', 0);
  assert.strictEqual(zeroed.length, 1);
  assert.strictEqual(zeroed[0].id, 'prod-2-shade-02');
});

test('removeLineItem deletes item from cart', () => {
  const removed = removeLineItem(mockItems, 'prod-2-shade-02');
  assert.strictEqual(removed.length, 1);
  assert.strictEqual(removed[0].id, 'prod-1-shade-01');
});
