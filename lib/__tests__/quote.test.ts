import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toQuote, couponToSend, couponMessage, lineProblemMessage } from '../quote.ts';

const raw = {
  items: [
    { product_id: 'p1', shade_id: null, title: 'Serum', shade_name: null, shade_code: null, unit_price: 800, quantity: 2, line_total: 1600, problem: null },
    { product_id: 'gone', shade_id: null, title: null, shade_name: null, shade_code: null, unit_price: null, quantity: 1, line_total: null, problem: 'unknown_product' },
  ],
  subtotal: 1600,
  discount_amount: 0,
  coupon: { code: 'SAVE', applied: false, reason: 'expired' },
  zone: null,
  shipping_fee: null,
  total: null,
  pay_now: null,
  pay_on_delivery: null,
};

test('toQuote keeps an unknown delivery fee as null, never zero', () => {
  const quote = toQuote(raw, null);
  assert.deepEqual([quote.shippingFee, quote.total, quote.payNow, quote.payOnDelivery], [null, null, null, null]);
  assert.equal(quote.subtotal, 1600);
  assert.equal(quote.items[0].lineTotal, 1600);
  assert.equal(quote.items[1].problem, 'unknown_product');
  assert.equal(quote.freeShippingMin, null);
});

test('only an applied coupon is sent with the order', () => {
  assert.equal(couponToSend(toQuote(raw, null)), undefined);
  assert.equal(couponToSend(toQuote({ ...raw, coupon: { code: 'SAVE', applied: true, reason: null } }, null)), 'SAVE');
  assert.equal(couponToSend(null), undefined);
});

test('buyers are told why a coupon or a line cannot be used', () => {
  for (const reason of ['unknown', 'disabled', 'not_started', 'expired', 'used_up', 'min_spend']) {
    assert.ok(couponMessage(reason).length > 10, reason);
  }
  assert.notEqual(couponMessage('expired'), couponMessage('min_spend'));
  for (const problem of ['unknown_product', 'bad_quantity', 'out_of_stock', 'insufficient_stock', 'shade_unavailable'] as const) {
    assert.ok(lineProblemMessage(problem).length > 10, problem);
  }
});
