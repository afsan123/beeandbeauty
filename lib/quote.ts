import type { DbRow } from './supabase/row.ts';
// The price of a cart as the database computed it. Safe to import in the browser.
export type Zone = 'dhaka' | 'outside';

export type LineProblem =
  | 'unknown_product' | 'bad_quantity' | 'out_of_stock' | 'insufficient_stock' | 'shade_unavailable';

export interface QuoteLine {
  productId: string;
  shadeId: string | null;
  title: string | null;
  shadeName: string | null;
  shadeCode: string | null;
  unitPrice: number | null;
  quantity: number;
  lineTotal: number | null;
  problem: LineProblem | null;
}

export interface Quote {
  items: QuoteLine[];
  subtotal: number;
  discountAmount: number;
  coupon: { code: string; applied: boolean; reason: string | null } | null;
  zone: Zone | null;
  /** Null until a delivery area is chosen. */
  shippingFee: number | null;
  total: number | null;
  payNow: number | null;
  payOnDelivery: number | null;
  /** Null when free delivery is not offered. */
  freeShippingMin: number | null;
}

const amount = (value: unknown): number | null => (value == null ? null : Number(value));

export function toQuote(raw: DbRow, freeShippingMin: number | null): Quote {
  return {
    items: (raw.items ?? []).map((line: DbRow): QuoteLine => ({
      productId: line.product_id,
      shadeId: line.shade_id,
      title: line.title,
      shadeName: line.shade_name,
      shadeCode: line.shade_code,
      unitPrice: amount(line.unit_price),
      quantity: Number(line.quantity),
      lineTotal: amount(line.line_total),
      problem: line.problem,
    })),
    subtotal: Number(raw.subtotal),
    discountAmount: Number(raw.discount_amount),
    coupon: raw.coupon ?? null,
    zone: raw.zone ?? null,
    shippingFee: amount(raw.shipping_fee),
    total: amount(raw.total),
    payNow: amount(raw.pay_now),
    payOnDelivery: amount(raw.pay_on_delivery),
    freeShippingMin,
  };
}

/** A code that does not apply is never sent: the order would be refused. */
export function couponToSend(quote: Quote | null): string | undefined {
  return quote?.coupon?.applied ? quote.coupon.code : undefined;
}

const COUPON_REASONS: Record<string, string> = {
  unknown: 'This code does not exist.',
  disabled: 'This code is not active.',
  not_started: 'This offer has not started yet.',
  expired: 'This code has expired.',
  used_up: 'This code has been fully used.',
  min_spend: 'Your bag is below the minimum spend for this code.',
};

export function couponMessage(reason: string): string {
  return COUPON_REASONS[reason] ?? 'This code cannot be used.';
}

const LINE_PROBLEMS: Record<LineProblem, string> = {
  unknown_product: 'This item is no longer sold.',
  bad_quantity: 'Choose a quantity from 1 to 99.',
  out_of_stock: 'This item is out of stock.',
  insufficient_stock: 'We do not have this many in stock.',
  shade_unavailable: 'This shade is not available.',
};

export function lineProblemMessage(problem: LineProblem): string {
  return LINE_PROBLEMS[problem];
}
