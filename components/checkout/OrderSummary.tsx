'use client';

import React from 'react';
import Image from 'next/image';
import { CartItem } from '../../data/types';
import { lineProblemMessage, type Quote } from '../../lib/quote';
import { formatPrice } from '../../lib/formatters';
import { QuoteTotals } from '../cart/QuoteTotals';

export interface OrderSummaryProps {
  items: CartItem[];
  quote: Quote | null;
  error?: string | null;
  onRetry?: () => void;
  onRemove: (id: string) => void;
}

export function OrderSummary({ items, quote, error, onRetry, onRemove }: OrderSummaryProps) {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="bg-[#FAF8F5] border border-[#EAE2D5] rounded-[2px] p-5 text-[#111111]">
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#111111] pb-3 border-b border-[#E8DFD1]">
        Order Summary ({count} {count === 1 ? 'item' : 'items'})
      </h3>

      <div className="divide-y divide-[#EFE7DC] max-h-72 overflow-y-auto py-2 pr-1">
        {items.map((item, index) => {
          const line = quote?.items[index];
          return (
            <div key={item.id} className="py-2.5 flex items-center gap-3 text-xs">
              <div className="relative w-12 h-12 bg-white rounded-[2px] overflow-hidden shrink-0 border border-neutral-200">
                <Image src={item.image} alt={item.title} fill sizes="48px" className="object-cover" />
                <span className="absolute -top-1 -right-1 bg-[#111111] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {item.quantity}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-neutral-900 truncate">{item.title}</p>
                {item.selectedShade && (
                  <p className="text-[11px] text-neutral-500 truncate">
                    Shade: {item.selectedShade.code} {item.selectedShade.name}
                  </p>
                )}
                {line?.problem && (
                  <p role="alert" className="text-[11px] font-semibold text-[#C53030]">
                    {lineProblemMessage(line.problem)}{' '}
                    <button type="button" onClick={() => onRemove(item.id)} className="underline cursor-pointer">
                      Remove
                    </button>
                  </p>
                )}
              </div>

              <div className="font-semibold text-neutral-900 shrink-0">
                {formatPrice((line?.unitPrice ?? item.price) * item.quantity)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-[#E8DFD1]">
        <QuoteTotals quote={quote} error={error} onRetry={onRetry} />
      </div>
    </div>
  );
}
