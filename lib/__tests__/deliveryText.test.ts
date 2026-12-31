import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliverySummary } from '../deliveryText.ts';

const terms = { dhakaFee: 70, outsideFee: 120, freeShippingMin: null, outsideAdvanceRequired: true };

test('delivery wording follows the settings', () => {
  assert.equal(deliverySummary(terms), 'Inside Dhaka ৳70, cash on delivery. Outside Dhaka ৳120, delivery charge paid in advance.');
  assert.ok(deliverySummary({ ...terms, freeShippingMin: 2500 }).endsWith('Free delivery on orders of ৳2,500 or more.'));
  assert.ok(!deliverySummary(terms).includes('Free'));
});
