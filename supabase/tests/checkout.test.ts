import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { submitOrder, type OrderInput } from '../../lib/services/checkoutService.ts';
import {
  getAllOrders, getOrderMetrics, markAdvanceReceived, trackOrderByPhone, updateOrderStatus, updatePaymentStatus,
} from '../../lib/services/orderService.ts';
import { getAllCustomers, getCustomerById } from '../../lib/services/customerService.ts';
import { resetData, seedProduct, serviceClient } from './helpers.ts';

const db = serviceClient();
const input = (productId: string, over: Partial<OrderInput> = {}): OrderInput => ({
  idempotencyKey: randomUUID(), expectedTotal: 870, customerName: 'Rahima', customerPhone: '01712345678',
  streetAddress: 'House 12', zone: 'dhaka', items: [{ productId, quantity: 1 }], ...over,
});
const stockOf = async (id: string) =>
  (await db.from('product_inventory').select('stock_quantity').eq('product_id', id).single()).data!.stock_quantity;
const place = async (id: string, over: Partial<OrderInput> = {}) => {
  const result = await submitOrder(input(id, over));
  assert.ok(result.ok, JSON.stringify(result));
  return result.data;
};

describe('checkout service', () => {
  let id: string;
  beforeEach(async () => {
    resetData();
    id = await seedProduct({ price: 800, stock: 5 });
  });

  it('places an order without an email and returns no secrets', async () => {
    const placed = await place(id);
    assert.match(placed.orderNumber, /^BB-/);
    assert.deepEqual([placed.quote.total, placed.replayed, placed.emailSent], [870, false, false]);
    assert.ok(!JSON.stringify(placed).includes('access'));
    const [order] = await getAllOrders({ search: '0171' });
    assert.deepEqual([order.orderStatus, order.customerEmail], ['pending', '']);
  });

  it('answers a repeated submit with the same order', async () => {
    const same = input(id);
    const first = await submitOrder(same);
    const second = await submitOrder(same);
    assert.ok(first.ok && second.ok);
    assert.equal(second.data.orderNumber, first.data.orderNumber);
    assert.equal(second.data.replayed, true);
    assert.equal(await stockOf(id), 4);
  });

  it('explains why an order was refused', async () => {
    const changed = await submitOrder(input(id, { expectedTotal: 1 }));
    assert.ok(!changed.ok);
    assert.deepEqual([changed.code, changed.quote?.total], ['total_changed', 870]);
    const tooMany = await submitOrder(input(id, { items: [{ productId: id, quantity: 9 }] }));
    assert.ok(!tooMany.ok);
    assert.equal(tooMany.code, 'stock');
    const coupon = await submitOrder(input(id, { couponCode: 'TESTNONE' }));
    assert.ok(!coupon.ok);
    assert.equal(coupon.code, 'coupon');
  });

  it('links the order to a new account by email without overwriting an existing profile', async () => {
    const first = await place(id, { customerEmail: 'buyer@example.com' });
    assert.equal(first.accountCreated, true);
    await db.from('customer_profiles').update({ full_name: 'Kept Name' }).eq('email', 'buyer@example.com');
    await place(id, { customerEmail: 'buyer@example.com', customerName: 'Someone Else' });
    const { data } = await db.from('customer_profiles').select('id, full_name').eq('email', 'buyer@example.com').single();
    assert.equal(data!.full_name, 'Kept Name');
    const { count } = await db.from('orders').select('id', { count: 'exact', head: true }).eq('customer_id', data!.id);
    assert.equal(count, 2);
  });

  it('links a signed-in buyer who gives no email', async () => {
    const user = await db.auth.admin.createUser({ email: 'in@example.com', password: 'local-test-only', email_confirm: true });
    await db.from('customer_profiles').insert({ id: user.data.user!.id, email: 'in@example.com' });
    const result = await submitOrder(input(id), user.data.user!.id);
    assert.ok(result.ok);
    const { data } = await db.from('orders').select('customer_id').single();
    assert.equal(data!.customer_id, user.data.user!.id);
  });

  it('tracks an order only with its phone number and shows real progress', async () => {
    const placed = await place(id);
    assert.equal(await trackOrderByPhone(placed.orderNumber, '01999999999'), null);
    const tracked = await trackOrderByPhone(placed.orderNumber.toLowerCase(), '+8801712345678');
    assert.deepEqual(tracked!.timeline.map((s) => [s.title, s.status]), [
      ['Order received', 'current'], ['Confirmed', 'upcoming'], ['Being prepared', 'upcoming'],
      ['Dispatched', 'upcoming'], ['Delivered', 'upcoming'],
    ]);
  });

  it('lists a buyer with their orders in the admin customer view', async () => {
    await place(id);
    const [customer] = await getAllCustomers();
    assert.deepEqual([customer.name, customer.totalOrders, customer.totalSpent], ['Rahima', 1, 870]);
    assert.equal((await getCustomerById(customer.id))!.id, customer.id);
  });

  it('returns stock once on cancel and never reopens a cancelled order', async () => {
    const placed = await place(id);
    await updateOrderStatus(placed.orderNumber, 'cancelled');
    await updateOrderStatus(placed.orderNumber, 'cancelled');
    assert.equal(await stockOf(id), 5);
    await assert.rejects(updateOrderStatus(placed.orderNumber, 'confirmed'), /cancelled/);
    const tracked = await trackOrderByPhone(placed.orderNumber, '01712345678');
    assert.deepEqual(tracked!.timeline.map((s) => s.title), ['Cancelled']);
  });

  it('refuses to cancel a dispatched order', async () => {
    const placed = await place(id);
    await updateOrderStatus(placed.orderNumber, 'shipped');
    await assert.rejects(updateOrderStatus(placed.orderNumber, 'cancelled'), /dispatched/i);
  });

  it('records a received advance without calling the order paid', async () => {
    const placed = await place(id, { zone: 'outside', expectedTotal: 920, advanceMethod: 'bkash', advanceTxnId: 'ABC123' });
    const order = await markAdvanceReceived(placed.orderNumber);
    assert.ok(order!.advanceReceivedAt);
    assert.deepEqual([order!.paymentStatus, order!.advanceDue, order!.advanceTxnId], ['pending', 120, 'ABC123']);
  });
});

describe('admin order figures', () => {
  it('adds up saved orders and leaves cancelled ones out of revenue', async () => {
    resetData();
    const id = await seedProduct({ price: 800, stock: 5 });
    const kept = await place(id);
    const dropped = await place(id);
    await updateOrderStatus(kept.orderNumber, 'shipped', 'CN-1');
    await updatePaymentStatus(kept.orderNumber, 'paid');
    await updateOrderStatus(dropped.orderNumber, 'cancelled');
    const metrics = await getOrderMetrics();
    assert.deepEqual(
      [metrics.totalOrders, metrics.totalRevenue, metrics.shippedCount, metrics.cancelledCount, metrics.aov],
      [2, 870, 1, 1, 870]
    );
  });
});
