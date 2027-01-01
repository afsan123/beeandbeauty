import { normalizeBdPhone } from '../security/phone.ts';
import type { Zone } from '../quote.ts';

export interface OrderInput {
  idempotencyKey: string;
  expectedTotal: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  streetAddress: string;
  district?: string;
  notes?: string;
  zone: Zone;
  advanceMethod?: 'bkash' | 'nagad';
  advanceTxnId?: string;
  couponCode?: string;
  items: { productId: string; shadeId?: string; quantity: number }[];
}

export type FieldErrors = Record<string, string>;

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function addressErrors(input: Record<string, unknown>): FieldErrors {
  const errors: FieldErrors = {};
  const email = text(input.customerEmail, 200);
  if (!text(input.customerName, 120)) errors.customerName = 'Enter your name.';
  if (!/^01[3-9]\d{8}$/.test(normalizeBdPhone(text(input.customerPhone, 30)))) {
    errors.customerPhone = 'Enter a Bangladesh mobile number, such as 01712345678.';
  }
  if (text(input.streetAddress, 500).length < 8) errors.streetAddress = 'Enter your full delivery address: house, road and area.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.customerEmail = 'Check the email address, or leave it empty.';
  return errors;
}

/** `advanceDue` is known only to the caller; the database enforces it either way. */
export function parseOrderInput(
  raw: unknown,
  { advanceDue = false }: { advanceDue?: boolean } = {}
): { ok: true; data: OrderInput } | { ok: false; fieldErrors: FieldErrors } {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const errors = addressErrors(input);

  if (input.zone !== 'dhaka' && input.zone !== 'outside') errors.zone = 'Choose inside or outside Dhaka.';

  const items = Array.isArray(input.items) ? input.items : [];
  const itemsValid = items.every(
    (i: Partial<OrderInput['items'][number]> | null) => typeof i?.productId === 'string' && Number.isInteger(i.quantity) && Number(i.quantity) > 0
  );
  if (!items.length || !itemsValid) errors.items = 'Your bag is empty.';

  const method = input.advanceMethod === 'bkash' || input.advanceMethod === 'nagad' ? input.advanceMethod : undefined;
  const txn = text(input.advanceTxnId, 60);
  if (advanceDue && !txn) errors.advanceTxnId = 'Enter the transaction ID from your payment.';
  if (advanceDue && !method) errors.advanceMethod = 'Choose bKash or Nagad.';

  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  return {
    ok: true,
    data: {
      idempotencyKey: text(input.idempotencyKey, 60),
      expectedTotal: Number(input.expectedTotal),
      customerName: text(input.customerName, 120),
      customerPhone: normalizeBdPhone(text(input.customerPhone, 30)),
      customerEmail: text(input.customerEmail, 200).toLowerCase() || undefined,
      streetAddress: text(input.streetAddress, 500),
      district: text(input.district, 80) || undefined,
      notes: text(input.notes, 1000) || undefined,
      zone: input.zone as Zone,
      advanceMethod: method,
      advanceTxnId: txn || undefined,
      couponCode: text(input.couponCode, 40) || undefined,
      items: items.map((i: OrderInput['items'][number]) => ({ productId: i.productId, shadeId: i.shadeId || undefined, quantity: i.quantity })),
    },
  };
}
