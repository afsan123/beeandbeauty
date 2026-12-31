'use client';

import { useEffect, useState } from 'react';
import type { CartItem } from '../../data/types';
import type { Quote, Zone } from '../../lib/quote';

export const toLines = (items: CartItem[]) =>
  items.map((item) => ({ productId: item.productId, shadeId: item.selectedShade?.id, quantity: item.quantity }));

/** Prices the bag on the server. A result is used only while it matches the current bag. */
export function useQuote(items: CartItem[], zone: Zone | null, coupon: string | null, enabled = true) {
  const request = enabled && items.length ? JSON.stringify({ items: toLines(items), zone, coupon }) : null;
  const [result, setResult] = useState<{ request: string; quote?: Quote; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: request,
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResult({ request, quote: data.quote });
      } catch {
        if (!controller.signal.aborted) setResult({ request, error: 'Could not price your bag. Check your connection.' });
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, attempt]);

  const current = result && result.request === request ? result : null;
  return {
    quote: current?.quote ?? null,
    error: current?.error ?? null,
    loading: Boolean(request) && !current,
    refresh: () => {
      setResult(null);
      setAttempt((n) => n + 1);
    },
  };
}
