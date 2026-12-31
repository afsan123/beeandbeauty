import type { Quote } from './quote.ts';

export type FailureCode = 'invalid' | 'unavailable' | 'stock' | 'coupon' | 'total_changed' | 'limited' | 'failed';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: FailureCode; message: string; fieldErrors?: Record<string, string>; quote?: Quote };
