import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../../app/api/cart/quote/route.ts';
import { resetData, seedProduct, sql } from './helpers.ts';

const call = (body: unknown) =>
  POST(new Request('http://localhost/api/cart/quote', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));

describe('POST /api/cart/quote', () => {
  let id: string;
  before(async () => {
    resetData();
    sql('update public.store_settings set free_shipping_min = null');
    id = await seedProduct({ price: 800, stock: 5 });
  });

  it('prices a cart from the database', async () => {
    const res = await call({ items: [{ productId: id, quantity: 2 }], zone: 'outside', coupon: null });
    assert.equal(res.status, 200);
    const { quote } = await res.json();
    assert.deepEqual([quote.subtotal, quote.shippingFee, quote.total, quote.payNow, quote.freeShippingMin], [1600, 120, 1720, 120, null]);
  });

  it('rejects a request that is not a cart', async () => {
    for (const body of ['{', {}, { items: 'x' }, { items: [{ productId: 1, quantity: 1 }] }, { items: [], zone: 'mars' }]) {
      assert.equal((await call(body)).status, 400, JSON.stringify(body));
    }
  });

  it('answers with an error, never a zero total, when the database cannot price it', async () => {
    sql('revoke execute on function public.quote_cart(jsonb, text, text) from service_role');
    try {
      const res = await call({ items: [{ productId: id, quantity: 1 }], zone: 'dhaka' });
      assert.equal(res.status, 503);
      assert.equal((await res.json()).quote, undefined);
    } finally {
      sql('grant execute on function public.quote_cart(jsonb, text, text) to service_role');
    }
  });
});
