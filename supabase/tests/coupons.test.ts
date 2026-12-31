import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { createCoupon, deleteCoupon, getAllCoupons, toggleCouponStatus } from '../../lib/services/couponService.ts';
import { resetData, seedProduct, serviceClient } from './helpers.ts';

describe('coupon administration', () => {
  let productId: string;
  before(async () => {
    resetData();
    productId = await seedProduct({ price: 2000, stock: 5 });
  });

  const price = async (code: string) =>
    (await serviceClient().rpc('quote_cart', { p_items: [{ product_id: productId, quantity: 1 }], p_coupon: code })).data;

  it('saves, switches off and deletes a coupon that pricing then follows', async () => {
    const created = await createCoupon({ code: 'testvip', discountType: 'percentage', discountValue: 15, maxDiscount: 500 });
    assert.equal(created.code, 'TESTVIP');
    assert.ok((await getAllCoupons()).some((c) => c.code === 'TESTVIP'));
    assert.equal((await price('TESTVIP')).discount_amount, 300);
    assert.equal(await toggleCouponStatus('TESTVIP', false), true);
    assert.equal((await price('TESTVIP')).coupon.reason, 'disabled');
    assert.equal(await deleteCoupon('TESTVIP'), true);
    assert.equal((await price('TESTVIP')).coupon.reason, 'unknown');
  });

  it('reports failures instead of pretending', async () => {
    await createCoupon({ code: 'TESTDUP', discountType: 'fixed', discountValue: 100 });
    await assert.rejects(createCoupon({ code: 'TESTDUP', discountType: 'fixed', discountValue: 100 }), /already exists/);
    assert.equal(await toggleCouponStatus('TESTMISSING', true), false);
    assert.equal(await deleteCoupon('TESTMISSING'), false);
  });
});
