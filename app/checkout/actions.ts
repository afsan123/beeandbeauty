'use server';

import { enforceRateLimit } from '../../lib/security/sharedRateLimit.ts';
import { headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { STORE_TAGS } from '../../lib/cache/tags.ts';
import { getClientIp } from '../../lib/security/rateLimit.ts';
import { getCurrentCustomer } from '../../lib/supabase/server.ts';
import { ORDER_FAILED, submitOrder, type PlacedOrder } from '../../lib/services/checkoutService.ts';
import { parseOrderInput } from '../../lib/validation/order.ts';
import type { ActionResult } from '../../lib/actionResult.ts';

export async function placeOrder(input: unknown): Promise<ActionResult<PlacedOrder>> {
  const ip = getClientIp(new Request('http://action', { headers: await headers() }));
  if (!(await enforceRateLimit(`orders:${ip}`, 8, 10 * 60 * 1000)).ok) {
    return { ok: false, code: 'limited', message: 'Too many attempts. Please wait a few minutes or order on WhatsApp.' };
  }

  const parsed = parseOrderInput(input);
  if (!parsed.ok) {
    return { ok: false, code: 'invalid', message: Object.values(parsed.fieldErrors)[0], fieldErrors: parsed.fieldErrors };
  }

  try {
    const customer = await getCurrentCustomer();
    const result = await submitOrder(parsed.data, customer?.id);
    if (result.ok && !result.data.replayed) updateTag(STORE_TAGS.products);
    return result;
  } catch (err) {
    console.error('[checkout] placeOrder failed:', err instanceof Error ? err.message : err);
    return { ok: false, code: 'failed', message: ORDER_FAILED };
  }
}
