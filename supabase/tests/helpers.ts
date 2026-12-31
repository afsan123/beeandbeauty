import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  throw new Error('Database tests only run against a local Supabase. Use `npm run test:db`.');
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export function serviceClient(): SupabaseClient {
  return createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
}

export function anonClient(): SupabaseClient {
  return createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
}

export async function userClient(email: string): Promise<SupabaseClient> {
  const password = randomUUID();
  const { error: createError } = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError) throw createError;
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

/** Runs SQL as the database owner and returns the rows. */
export function sql<Row = Record<string, unknown>>(query: string): Row[] {
  const out = execFileSync('node_modules/.bin/supabase', ['db', 'query', '-o', 'json', query], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Statements without rows print a command tag ("DO", "DELETE 0") instead of JSON.
  const parsed = /^\s*[[{]/.test(out) ? JSON.parse(out) : [];
  return Array.isArray(parsed) ? parsed : (parsed.rows ?? []);
}

export async function seedProduct(input: { price: number; stock: number; slug?: string }): Promise<string> {
  const db = serviceClient();
  const id = `test-${randomUUID()}`;
  const slug = input.slug ?? id;

  const category = await db.from('categories').upsert(
    { id: 'skincare', slug: 'skincare', name: 'Skincare', short_title: 'Skincare' },
    { onConflict: 'slug', ignoreDuplicates: true },
  );
  if (category.error) throw category.error;

  const product = await db.from('products').insert({
    id,
    slug,
    title: `Test product ${slug}`,
    category_slug: 'skincare',
    category_name: 'Skincare',
    price: input.price,
  });
  if (product.error) throw product.error;

  const inventory = await db
    .from('product_inventory')
    .upsert({ product_id: id, stock_quantity: input.stock }, { onConflict: 'product_id' });
  if (inventory.error) throw inventory.error;

  return id;
}

/** Empties everything tests write. Categories and seeded settings stay. */
export function resetData(): void {
  // `db query` accepts one statement, so the reset is a single DO block.
  sql(`do $reset$ begin
    truncate public.brands, public.order_items, public.orders, public.products, public.product_inventory,
    public.product_reviews, public.contact_inquiries, public.newsletter_subscribers,
    public.studio_tutorials, public.studio_bookings, public.banners, public.limited_offers,
    public.customer_notes, public.customer_profiles, public.admin_session_revocations cascade;
    delete from auth.users;
    delete from public.coupons where code like 'TEST%';
  end $reset$`);
}
