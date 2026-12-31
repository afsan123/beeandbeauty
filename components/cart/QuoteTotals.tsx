import React from 'react';
import type { Quote } from '../../lib/quote';
import { formatPrice } from '../../lib/formatters';

const money = (value: number | null | undefined) => (value == null ? '…' : formatPrice(value));

function Row({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${accent ? 'text-[#2E7D32] font-semibold' : 'text-neutral-600'}`}>
      <span>{label}</span>
      <span className={strong || accent ? 'font-semibold' : 'font-semibold text-neutral-900'}>{value}</span>
    </div>
  );
}

/** The same figures on the drawer, the bag page and checkout. */
export function QuoteTotals({ quote, error, onRetry }: { quote: Quote | null; error?: string | null; onRetry?: () => void }) {
  if (error) {
    return (
      <p role="alert" className="text-xs text-[#C53030]">
        {error}{' '}
        {onRetry && (
          <button type="button" onClick={onRetry} className="underline font-semibold cursor-pointer">
            Try again
          </button>
        )}
      </p>
    );
  }

  const fee = quote?.shippingFee;
  return (
    <div className="space-y-2 text-xs" aria-live="polite" aria-busy={!quote}>
      <Row label="Subtotal" value={money(quote?.subtotal)} />
      {!!quote?.discountAmount && (
        <Row label={`Discount (${quote.coupon?.code})`} value={`-${formatPrice(quote.discountAmount)}`} accent />
      )}
      <Row
        label="Delivery"
        value={!quote ? '…' : fee == null ? 'Chosen at checkout' : fee === 0 ? 'FREE' : formatPrice(fee)}
      />
      <div className="flex justify-between gap-3 text-sm font-bold text-[#6A1B6D] pt-2 border-t border-neutral-200">
        <span className="uppercase tracking-wider">{quote && quote.total == null ? 'Before delivery' : 'Total'}</span>
        <span className="text-base">
          {money(quote && (quote.total ?? quote.subtotal - quote.discountAmount))}
        </span>
      </div>
      {!!quote?.payNow && (
        <>
          <Row label="Pay now (delivery charge)" value={formatPrice(quote.payNow)} strong />
          <Row label="Pay on delivery" value={money(quote.payOnDelivery)} />
        </>
      )}
    </div>
  );
}
