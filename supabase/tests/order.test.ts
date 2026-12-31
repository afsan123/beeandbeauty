import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resetData, seedProduct, serviceClient } from './helpers.ts';

const db = serviceClient();

function payload(productId: string, over: Record<string, unknown> = {}) {
  return {
    idempotency_key: randomUUID(), expected_total: 870, customer_name: 'রহিমা', customer_phone: '+8801712345678',
    street_address: 'বাড়ি ১২, রোড ৫', zone: 'dhaka', payment_method: 'cod',
    items: [{ product_id: productId, quantity: 1 }], ...over,
  };
}
const place = (p: Record<string, unknown>) => db.rpc('place_order', { p });
const stockOf = async (id: string) =>
  (await db.from('product_inventory').select('stock_quantity').eq('product_id', id).single()).data!.stock_quantity;
const orderCount = async () => (await db.from('orders').select('id', { count: 'exact', head: true })).count;
const usedCount = async (code: string) => (await db.from('coupons').select('used_count').eq('code', code).single()).data!.used_count;

describe('place_order', () => {
  beforeEach(() => resetData());

  it('saves a new order with the database price and ignores caller money fields', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    const { data, error } = await place(payload(id, { discount_amount: 700, shipping_fee: 0, items: [{ product_id: id, quantity: 1, price: 1 }] }));
    assert.equal(error, null);
    assert.match(data.order_number, /^BB-\d{4}-\d{6}-[0-9a-f]{6}$/);
    assert.deepEqual([data.total, data.shipping_fee, data.discount_amount, data.replayed], [870, 70, 0, false]);
    assert.ok(data.access_token.length >= 32);
    const saved = (await db.from('orders').select('order_status, total_amount, customer_phone, advance_due').eq('id', data.id).single()).data!;
    assert.deepEqual(saved, { order_status: 'pending', total_amount: 870, customer_phone: '01712345678', advance_due: 0 });
    assert.equal(await stockOf(id), 4);
  });

  it('turns a double submit into one order', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    const p = payload(id);
    const results = await Promise.all([place(p), place(p), place(p)]);
    assert.deepEqual(results.map((r) => r.error), [null, null, null]);
    assert.equal(new Set(results.map((r) => r.data.order_number)).size, 1);
    assert.equal(results.filter((r) => r.data.replayed === false).length, 1);
    assert.equal(await orderCount(), 1);
    assert.equal(await stockOf(id), 4);
  });

  it('rejects a reused key with different contents', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    const p = payload(id);
    await place(p);
    const again = await place({ ...p, street_address: 'Somewhere else' });
    assert.equal(again.error?.code, 'BB001');
    assert.equal(await orderCount(), 1);
  });

  it('sells the last unit once', async () => {
    const id = await seedProduct({ price: 800, stock: 1 });
    const results = await Promise.all([place(payload(id)), place(payload(id))]);
    assert.deepEqual(results.map((r) => r.error?.code ?? 'ok').sort(), ['BB003', 'ok']);
    assert.equal(await stockOf(id), 0);
  });

  it('saves nothing and returns the new total when the price changed', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    await db.from('products').update({ price: 900 }).eq('id', id);
    const { error } = await place(payload(id));
    assert.equal(error?.code, 'BB005');
    assert.equal(JSON.parse(error!.details).total, 970);
    assert.equal(await orderCount(), 0);
    assert.equal(await stockOf(id), 5);
  });

  it('checks two shades of one product against the same stock', async () => {
    const id = await seedProduct({ price: 400, stock: 1 });
    await db.from('products').update({ shades: [{ id: 'a', name: 'A', code: '1' }, { id: 'b', name: 'B', code: '2' }] }).eq('id', id);
    const { error } = await place(payload(id, { items: [{ product_id: id, shade_id: 'a', quantity: 1 }, { product_id: id, shade_id: 'b', quantity: 1 }] }));
    assert.equal(error?.code, 'BB003');
    assert.equal(await stockOf(id), 1);
  });

  it('gives the last coupon use to one buyer and saves nothing on a bad coupon', async () => {
    const id = await seedProduct({ price: 1200, stock: 5 });
    await db.from('coupons').insert({ code: 'TESTONE', discount_type: 'fixed', discount_value: 200, usage_limit: 1 });
    const results = await Promise.all([1, 2].map(() => place(payload(id, { coupon_code: 'testone', expected_total: 1070 }))));
    assert.deepEqual(results.map((r) => r.error?.code ?? 'ok').sort(), ['BB004', 'ok']);
    const bad = await place(payload(id, { coupon_code: 'TESTNOPE', expected_total: 1270 }));
    assert.equal(bad.error?.code, 'BB004');
    assert.equal(await orderCount(), 1);
    assert.equal(await stockOf(id), 4);
    assert.equal(await usedCount('TESTONE'), 1);
  });

  it('needs the advance transaction outside Dhaka', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    const outside = { zone: 'outside', expected_total: 920 };
    assert.equal((await place(payload(id, outside))).error?.code, 'BB001');
    const paid = await place(payload(id, { ...outside, advance_method: 'bkash', advance_txn_id: 'ABC123' }));
    assert.equal(paid.error, null);
    assert.deepEqual([paid.data.pay_now, paid.data.pay_on_delivery], [120, 800]);
  });

  it('rejects missing details and bad phone numbers', async () => {
    const id = await seedProduct({ price: 800, stock: 5 });
    for (const over of [{ customer_name: ' ' }, { customer_phone: '12345' }, { street_address: '' }, { items: [] }, { payment_method: 'card' }, { idempotency_key: 'x' }]) {
      assert.equal((await place(payload(id, over))).error?.code, 'BB001', JSON.stringify(over));
    }
    assert.equal(await orderCount(), 0);
  });

  it('restores stock and coupon once when cancelled twice', async () => {
    const id = await seedProduct({ price: 1200, stock: 5 });
    await db.from('coupons').insert({ code: 'TESTBACK', discount_type: 'fixed', discount_value: 200 });
    const { data } = await place(payload(id, { coupon_code: 'TESTBACK', expected_total: 1070, items: [{ product_id: id, quantity: 1 }] }));
    assert.equal((await db.rpc('cancel_order', { p_order_id: data.id })).data, true);
    assert.equal((await db.rpc('cancel_order', { p_order_id: data.id })).data, false);
    assert.equal(await stockOf(id), 5);
    assert.equal(await usedCount('TESTBACK'), 0);
  });
});
