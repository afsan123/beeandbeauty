import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSupabaseAdmin } from '../supabase/admin.ts';

// Next.js would otherwise keep database replies between builds and deployments,
// where an admin edit cannot reach them.
test('database reads are never kept by the fetch cache', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://database.test';
  process.env.SUPABASE_SECRET_KEY = 'test-only';
  const realFetch = globalThis.fetch;
  let cache: RequestCache | undefined;
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    cache = init?.cache;
    return new Response('[]', { headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  try {
    await getSupabaseAdmin().from('products').select('*');
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(cache, 'no-store');
});
