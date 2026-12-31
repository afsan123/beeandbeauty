import { normalizeBdPhone } from '../security/phone.ts';
import { ServiceError } from '../services/serviceError.ts';
import type { StoreSettings } from '../services/storeSettings.ts';

function amount(value: unknown, label: string, min: number): number {
  const n = typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > 100000) {
    throw new ServiceError(`${label} must be a whole amount in taka, ${min} or more.`, 400);
  }
  return n;
}

function wallet(value: unknown, label: string): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return null;
  const phone = normalizeBdPhone(text);
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    throw new ServiceError(`${label} number must be a Bangladesh mobile number, such as 01712345678.`, 400);
  }
  return phone;
}

export function parseStoreSettings(raw: unknown): StoreSettings {
  const input = (raw ?? {}) as Record<string, unknown>;
  const free = input.freeShippingMin;
  const instructions = typeof input.paymentInstructions === 'string' ? input.paymentInstructions.trim() : '';
  if (instructions.length > 300) throw new ServiceError('Payment instructions can be at most 300 characters.', 400);

  return {
    dhakaFee: amount(input.dhakaFee, 'The inside Dhaka fee', 0),
    outsideFee: amount(input.outsideFee, 'The outside Dhaka fee', 0),
    freeShippingMin: free === null || free === undefined || free === '' ? null : amount(free, 'The free delivery threshold', 1),
    outsideAdvanceRequired: input.outsideAdvanceRequired !== false,
    bkashNumber: wallet(input.bkashNumber, 'bKash'),
    nagadNumber: wallet(input.nagadNumber, 'Nagad'),
    paymentInstructions: instructions || null,
  };
}
