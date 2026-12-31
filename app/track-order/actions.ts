'use server';

import { enforceRateLimit } from '../../lib/security/sharedRateLimit.ts';
import { headers } from 'next/headers';
import { getClientIp } from '../../lib/security/rateLimit.ts';
import { trackOrderByPhone, type StoredOrder, type TrackingStep } from '../../lib/services/orderService.ts';
import type { ActionResult } from '../../lib/actionResult.ts';

export type TrackedOrder = Omit<StoredOrder, 'accessToken' | 'customerId' | 'id' | 'advanceTxnId'>;

export async function trackOrder(
  orderNumber: string,
  phone: string
): Promise<ActionResult<{ order: TrackedOrder; timeline: TrackingStep[] }>> {
  const ip = getClientIp(new Request('http://action', { headers: await headers() }));
  if (!(await enforceRateLimit(`track:${ip}`, 20, 10 * 60 * 1000)).ok) {
    return { ok: false, code: 'limited', message: 'Too many attempts. Please wait a few minutes.' };
  }
  if (typeof orderNumber !== 'string' || typeof phone !== 'string' || !orderNumber.trim() || !phone.trim()) {
    return { ok: false, code: 'invalid', message: 'Enter your order number and mobile number.' };
  }

  try {
    const result = await trackOrderByPhone(orderNumber.slice(0, 60), phone.slice(0, 30));
    if (!result) {
      return {
        ok: false,
        code: 'invalid',
        message: 'No order matches that number and mobile. Check both, or message us on WhatsApp at +880 1754-502430.',
      };
    }
    const order: Partial<StoredOrder> = { ...result.order };
    // Never sent to the browser.
    delete order.accessToken;
    delete order.customerId;
    delete order.id;
    delete order.advanceTxnId;
    return { ok: true, data: { order: order as TrackedOrder, timeline: result.timeline } };
  } catch (err) {
    console.error('[orders] tracking failed:', err instanceof Error ? err.message : err);
    return { ok: false, code: 'failed', message: 'Could not check your order right now. Please try again.' };
  }
}
