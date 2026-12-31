import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { anonClient, resetData, seedProduct, serviceClient, sql } from './helpers.ts';

const db = serviceClient();

type Line = { product_id: string; shade_id?: string; quantity: number };

async function quote(items: Line[], zone: string | null = null, coupon: string | null = null) {
  const { data, error } = await db.rpc('quote_cart', { p_items: items, p_zone: zone, p_coupon: coupon });
  assert.equal(error, null);
  return data;
}

async function addCoupon(code: string, extra: Record<string, unknown> = {}) {
  const { error } = await db.from('coupons').insert({ code, discount_type: 'fixed', discount_value: 200, min_spend: 1000, ...extra });
  assert.equal(error, null);
}

describe('quote_cart', () => {
  let productId: string;

  before(async () => {
    resetData();
    productId = await seedProduct({ price: 800, stock: 5 });
  });
  beforeEach(() => sql('update public.store_settings set free_shipping_min = null'));
  after(() => sql('update public.store_settings set free_shipping_min = null'));

  const two = () => [{ product_id: productId, quantity: 2 }];

  it('charges the delivery fee by zone, and takes it in advance outside Dhaka', async () => {
    const unzoned = await quote(two());
    assert.equal(unzoned.subtotal, 1600);
    assert.equal(unzoned.shipping_fee, null);
    assert.equal(unzoned.total, null);

    const dhaka = await quote(two(), 'dhaka');
    assert.deepEqual([dhaka.shipping_fee, dhaka.total, dhaka.pay_now, dhaka.pay_on_delivery], [70, 1670, 0, 1670]);
    const outside = await quote(two(), 'outside');
    assert.deepEqual([outside.shipping_fee, outside.total, outside.pay_now, outside.pay_on_delivery], [120, 1720, 120, 1600]);
  });

  it('applies a coupon from the minimum spend, not one taka under it', async () => {
    await addCoupon('TESTMIN', { min_spend: 1600 });
    await addCoupon('TESTSHORT', { min_spend: 1601 });
    const met = await quote(two(), 'dhaka', 'testmin');
    assert.deepEqual([met.discount_amount, met.total, met.coupon.applied], [200, 1470, true]);
    const short = await quote(two(), 'dhaka', 'TESTSHORT');
    assert.deepEqual([short.discount_amount, short.coupon.applied, short.coupon.reason], [0, false, 'min_spend']);
  });

  it('says why a coupon does not apply', async () => {
    const day = 86_400_000;
    await addCoupon('TESTSOON', { starts_at: new Date(Date.now() + day).toISOString() });
    await addCoupon('TESTOLD', { expires_at: new Date(Date.now() - day).toISOString() });
    await addCoupon('TESTOFF', { is_active: false });
    await addCoupon('TESTUSED', { usage_limit: 1, used_count: 1 });
    for (const [code, reason] of [['TESTSOON', 'not_started'], ['TESTOLD', 'expired'], ['TESTOFF', 'disabled'], ['TESTUSED', 'used_up'], ['TESTNONE', 'unknown']]) {
      const result = await quote(two(), 'dhaka', code);
      assert.deepEqual([result.coupon.reason, result.discount_amount], [reason, 0], code);
    }
  });

  it('keeps the old seeded coupons switched off', async () => {
    const result = await quote([{ product_id: productId, quantity: 5 }], 'dhaka', 'BEE700');
    assert.equal(result.coupon.reason, 'disabled');
  });

  it('flags lines that cannot be sold and leaves them out of the subtotal', async () => {
    const empty = await seedProduct({ price: 100, stock: 0 });
    const shaded = await seedProduct({ price: 100, stock: 5 });
    await db.from('products').update({ shades: [{ id: 's1', name: 'Rose', code: '01' }, { id: 's2', name: 'Plum', code: '02' }] }).eq('id', shaded);
    await db.from('product_inventory').update({ shades_stock: { s2: false } }).eq('product_id', shaded);

    const result = await quote([
      { product_id: 'nope', quantity: 1 },
      { product_id: empty, quantity: 1 },
      { product_id: shaded, shade_id: 's2', quantity: 1 },
      { product_id: productId, quantity: 0 },
      { product_id: shaded, shade_id: 's1', quantity: 1 },
    ]);
    assert.deepEqual(result.items.map((i: { problem: string | null }) => i.problem),
      ['unknown_product', 'out_of_stock', 'shade_unavailable', 'bad_quantity', null]);
    assert.equal(result.subtotal, 100);
    assert.equal(result.items[4].shade_name, 'Rose');
  });

  it('checks stock against all lines of the same product together', async () => {
    const shaded = await seedProduct({ price: 100, stock: 3 });
    await db.from('products').update({ shades: [{ id: 's1', name: 'A', code: '01' }, { id: 's2', name: 'B', code: '02' }] }).eq('id', shaded);
    const result = await quote([
      { product_id: shaded, shade_id: 's1', quantity: 2 },
      { product_id: shaded, shade_id: 's2', quantity: 2 },
    ]);
    assert.deepEqual(result.items.map((i: { problem: string }) => i.problem), ['insufficient_stock', 'insufficient_stock']);
  });

  it('ships free over the threshold, judged before the discount', async () => {
    sql('update public.store_settings set free_shipping_min = 2500');
    const big = await seedProduct({ price: 2600, stock: 2 });
    await addCoupon('TESTFREE');
    const result = await quote([{ product_id: big, quantity: 1 }], 'outside', 'TESTFREE');
    assert.deepEqual([result.shipping_fee, result.pay_now, result.total], [0, 0, 2400]);
  });

  it('is not callable with the public key', async () => {
    const { error } = await anonClient().rpc('quote_cart', { p_items: two() });
    assert.equal(error?.code, '42501');
  });
});
