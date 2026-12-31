import { supabaseAdmin } from '../supabase/admin.ts';
import { notifyAdminOrderCreated } from './adminOrderSignal.ts';
import { provisionCustomerForOrder } from './customerAccount.ts';
import { toRpcItems } from './pricingService.ts';
import { toQuote, type Quote } from '../quote.ts';
import type { ActionResult, FailureCode } from '../actionResult.ts';
import type { OrderInput } from '../validation/order.ts';

export type { OrderInput };

export interface PlacedOrder {
  orderNumber: string;
  replayed: boolean;
  emailSent: boolean;
  accountCreated: boolean;
  quote: Quote;
}

const FAILURES: Record<string, FailureCode> = {
  BB001: 'invalid', BB002: 'unavailable', BB003: 'stock', BB004: 'coupon', BB005: 'total_changed',
};

export const ORDER_FAILED = 'We could not place your order. Nothing was charged. Please try again.';

// Key order and omitted fields must be stable: the database compares retries.
const toPayload = (input: OrderInput) => ({
  idempotency_key: input.idempotencyKey,
  expected_total: input.expectedTotal,
  customer_name: input.customerName,
  customer_phone: input.customerPhone,
  customer_email: input.customerEmail,
  street_address: input.streetAddress,
  district: input.district,
  notes: input.notes,
  zone: input.zone,
  payment_method: 'cod',
  advance_method: input.advanceMethod,
  advance_txn_id: input.advanceTxnId,
  coupon_code: input.couponCode,
  items: toRpcItems(input.items),
});

export async function submitOrder(input: OrderInput, signedInId?: string | null): Promise<ActionResult<PlacedOrder>> {
  const { data, error } = await supabaseAdmin.rpc('place_order', { p: toPayload(input) });
  if (error) {
    const code = FAILURES[error.code];
    if (!code) {
      console.error('[checkout] place_order failed:', error.code, error.message);
      return { ok: false, code: 'failed', message: ORDER_FAILED };
    }
    const quote = error.details?.startsWith('{') ? toQuote(JSON.parse(error.details), null) : undefined;
    return { ok: false, code, message: error.message, quote };
  }

  const placed: PlacedOrder = {
    orderNumber: data.order_number,
    replayed: data.replayed,
    emailSent: false,
    accountCreated: false,
    quote: toQuote(data, null),
  };
  if (data.replayed) return { ok: true, data: placed };

  // The order is saved. Nothing below may turn it into a failure.
  try {
    await notifyAdminOrderCreated();
    if (signedInId) {
      const { error: linkError } = await supabaseAdmin.from('orders').update({ customer_id: signedInId }).eq('id', data.id);
      if (linkError) console.error('[checkout] account link failed:', linkError.code, linkError.message);
    } else if (input.customerEmail) {
      const account = await provisionCustomerForOrder({
        orderId: data.id,
        orderNumber: data.order_number,
        email: input.customerEmail,
        fullName: input.customerName,
        phone: input.customerPhone,
      });
      placed.emailSent = account.emailSent;
      placed.accountCreated = account.accountCreated;
    }
  } catch (err) {
    console.error('[checkout] follow-up after order failed:', err instanceof Error ? err.message : err);
  }
  return { ok: true, data: placed };
}
