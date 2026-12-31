import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseStoreSettings } from '../validation/storeSettings.ts';

const form = {
  dhakaFee: 70, outsideFee: 120, freeShippingMin: null, outsideAdvanceRequired: true,
  bkashNumber: '', nagadNumber: '', paymentInstructions: '',
};

describe('delivery and payment settings', () => {
  it('stores empty payment fields as not set', () => {
    const parsed = parseStoreSettings(form);
    assert.equal(parsed.bkashNumber, null);
    assert.equal(parsed.freeShippingMin, null);
  });

  it('normalises a Bangladesh wallet number', () => {
    assert.equal(parseStoreSettings({ ...form, bkashNumber: '+880 1712-345678' }).bkashNumber, '01712345678');
  });

  it('refuses a wallet number or fee that would lose money', () => {
    assert.throws(() => parseStoreSettings({ ...form, nagadNumber: '12345' }), /Nagad/);
    assert.throws(() => parseStoreSettings({ ...form, dhakaFee: -1 }), /Dhaka/);
    assert.throws(() => parseStoreSettings({ ...form, outsideFee: '' }), /outside/i);
    assert.throws(() => parseStoreSettings({ ...form, freeShippingMin: 0 }), /free delivery/i);
  });
});
