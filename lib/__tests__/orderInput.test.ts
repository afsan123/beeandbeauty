import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOrderInput } from '../validation/order.ts';
import { orderWhatsAppUrl } from '../whatsapp.ts';

const base = {
  idempotencyKey: '7f0f6a7e-52a6-4d0b-8d0e-2a1b7c9e1f00', expectedTotal: 870, customerName: 'রহিমা আক্তার',
  customerPhone: '01712345678', streetAddress: 'বাড়ি ১২, রোড ৫, ধানমন্ডি', zone: 'dhaka',
  items: [{ productId: 'p1', quantity: 1 }],
};
const errorsOf = (over: Record<string, unknown>, advanceDue = false) => {
  const result = parseOrderInput({ ...base, ...over }, { advanceDue });
  return result.ok ? [] : Object.keys(result.fieldErrors);
};

test('accepts Bangla text, no email and no district', () => {
  const result = parseOrderInput(base);
  assert.ok(result.ok);
  assert.equal(result.data.customerName, 'রহিমা আক্তার');
  assert.equal(result.data.customerEmail, undefined);
});

test('reads +880 numbers the same as local ones', () => {
  const result = parseOrderInput({ ...base, customerPhone: '+880 1712-345678' });
  assert.ok(result.ok);
  assert.equal(result.data.customerPhone, '01712345678');
});

test('names each field that is wrong', () => {
  assert.deepEqual(errorsOf({ customerName: '  ' }), ['customerName']);
  assert.deepEqual(errorsOf({ customerPhone: '12345' }), ['customerPhone']);
  assert.deepEqual(errorsOf({ streetAddress: '' }), ['streetAddress']);
  assert.deepEqual(errorsOf({ zone: '' }), ['zone']);
  assert.deepEqual(errorsOf({ customerEmail: 'nope' }), ['customerEmail']);
  assert.deepEqual(errorsOf({ items: [] }), ['items']);
});

test('requires the transaction ID when a delivery advance is due', () => {
  assert.deepEqual(errorsOf({ zone: 'outside' }, true), ['advanceTxnId', 'advanceMethod']);
  assert.deepEqual(errorsOf({ zone: 'outside', advanceMethod: 'bkash', advanceTxnId: 'ABC123' }, true), []);
});

test('WhatsApp message carries the order details', () => {
  const url = new URL(orderWhatsAppUrl({
    orderNumber: 'BB-2026-000001-abc123', total: 1720,
    items: [{ title: 'Serum', shadeName: 'Rose', quantity: 2 }],
  }));
  assert.equal(url.origin + url.pathname, 'https://wa.me/8801754502430');
  const text = url.searchParams.get('text')!;
  for (const part of ['BB-2026-000001-abc123', '2 × Serum (Rose)', '৳1,720']) assert.ok(text.includes(part), part);
});
