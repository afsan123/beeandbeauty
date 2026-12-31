// Bag contents only. Prices, discounts and delivery come from the server quote.
import type { CartItem } from '../data/types.ts';

export interface CartTotals {
  subtotal: number;
  itemCount: number;
}

export function calculateSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function calculateItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function calculateCartTotals(items: CartItem[]): CartTotals {
  return { subtotal: calculateSubtotal(items), itemCount: calculateItemCount(items) };
}

export function addLineItem(
  items: CartItem[],
  newItem: Omit<CartItem, 'quantity'> & { quantity?: number }
): CartItem[] {
  const quantityToAdd = newItem.quantity && newItem.quantity > 0 ? newItem.quantity : 1;
  const existingIndex = items.findIndex((i) => i.id === newItem.id);

  if (existingIndex > -1) {
    return items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + quantityToAdd }
        : item
    );
  }

  return [...items, { ...newItem, quantity: quantityToAdd }];
}

export function updateLineItemQuantity(
  items: CartItem[],
  cartItemId: string,
  quantity: number
): CartItem[] {
  if (quantity <= 0) {
    return items.filter((item) => item.id !== cartItemId);
  }

  return items.map((item) =>
    item.id === cartItemId ? { ...item, quantity } : item
  );
}

export function removeLineItem(items: CartItem[], cartItemId: string): CartItem[] {
  return items.filter((item) => item.id !== cartItemId);
}
