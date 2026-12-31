import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { anonClient, resetData, seedProduct, serviceClient, sql, userClient } from './helpers.ts';

const DENIED = '42501';
const db = serviceClient();
const anon = anonClient();

async function customer(email: string): Promise<{ client: SupabaseClient; id: string }> {
  const client = await userClient(email);
  const id = (await client.auth.getUser()).data.user!.id;
  const profile = await db.from('customer_profiles').insert({ id, email, full_name: 'Before' });
  assert.equal(profile.error, null);
  return { client, id };
}

async function orderFor(customerId: string, orderNumber: string): Promise<void> {
  const { error } = await db.from('orders').insert({
    order_number: orderNumber, customer_id: customerId, customer_name: 'A', customer_email: 'a@example.com',
    customer_phone: '01712345678', street_address: 'Road 1', district: 'Dhaka', delivery_zone: 'dhaka',
    subtotal: 100, shipping_fee: 70, total_amount: 170, payment_method: 'cod', target_delivery: '24h',
  });
  assert.equal(error, null);
}

describe('access rules', () => {
  let mine: { client: SupabaseClient; id: string };
  let theirs: { client: SupabaseClient; id: string };
  let productId: string;

  before(async () => {
    resetData();
    productId = await seedProduct({ price: 500, stock: 1 });
    mine = await customer('mine@example.com');
    theirs = await customer('theirs@example.com');
    await orderFor(mine.id, 'TEST-MINE');
    await orderFor(theirs.id, 'TEST-THEIRS');
  });

  after(() => {
    sql('drop function if exists public.test_later_fn()');
    sql('drop table if exists public.test_later_table');
  });

  it('lets the public read the catalog only', async () => {
    assert.equal((await anon.from('products').select('id')).error, null);
    assert.equal((await anon.from('categories').select('id')).error, null);
    for (const table of ['coupons', 'product_reviews', 'product_inventory', 'orders', 'newsletter_subscribers']) {
      assert.equal((await anon.from(table).select('*')).error?.code, DENIED, table);
    }
  });

  it('refuses public writes', async () => {
    const writes: [string, Record<string, unknown>][] = [
      ['product_reviews', { product_id: productId, author_name: 'A', rating: 5, comment: 'Lovely texture', is_verified_buyer: false }],
      ['contact_inquiries', { full_name: 'A', email: 'a@example.com', subject: 'S', message: 'Hello there' }],
      ['newsletter_subscribers', { email: 's@example.com' }],
      ['studio_bookings', { client_name: 'A', client_phone: '01712345678', service_type: 'x', preferred_date: '2026-01-01' }],
    ];
    for (const [table, row] of writes) {
      assert.equal((await anon.from(table).insert(row)).error?.code, DENIED, table);
    }
  });

  it('lets a customer change only their name and phone, and see only their own orders', async () => {
    const { client, id } = mine;
    assert.equal((await client.from('customer_profiles').update({ full_name: 'After' }).eq('id', id)).error, null);
    assert.equal((await client.from('customer_profiles').update({ email: 'x@example.com' }).eq('id', id)).error?.code, DENIED);
    assert.equal((await client.from('customer_profiles').insert({ id: theirs.id, email: 'y@example.com' })).error?.code, DENIED);
    const orders = await client.from('orders').select('order_number');
    assert.deepEqual(orders.data, [{ order_number: 'TEST-MINE' }]);
  });

  it('keeps later tables and functions private', () => {
    sql('create function public.test_later_fn() returns int language sql as $$ select 1 $$');
    sql('create table public.test_later_table (id int)');
    const [row] = sql<Record<string, boolean>>(`select
      has_function_privilege('anon', 'public.test_later_fn()', 'execute') as anon_fn,
      has_function_privilege('authenticated', 'public.test_later_fn()', 'execute') as user_fn,
      has_table_privilege('anon', 'public.test_later_table', 'select') as anon_table,
      has_function_privilege('service_role', 'public.test_later_fn()', 'execute') as service_fn,
      has_table_privilege('service_role', 'public.test_later_table', 'insert') as service_table`);
    assert.deepEqual(row, { anon_fn: false, user_fn: false, anon_table: false, service_fn: true, service_table: true });
    sql('alter table public.test_later_table enable row level security');
  });
});
