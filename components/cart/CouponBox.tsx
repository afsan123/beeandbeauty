'use client';

import React, { useState } from 'react';
import { Tag, X } from 'lucide-react';
import { useCart } from '../../store/cart';
import { couponMessage, type Quote } from '../../lib/quote';
import { formatPrice } from '../../lib/formatters';

export function CouponBox({ quote }: { quote: Quote | null }) {
  const { appliedCoupon, applyCouponCode, removeCouponCode } = useCart();
  const [code, setCode] = useState('');

  if (appliedCoupon) {
    const result = quote?.coupon;
    const refused = result && !result.applied;
    return (
      <div
        role="status"
        className={`flex items-center justify-between gap-2 p-2.5 border rounded-[2px] text-xs font-semibold ${
          refused ? 'bg-red-50 border-red-200 text-[#C53030]' : 'bg-[#E8F5E9] border-[#C8E6C9] text-[#2E7D32]'
        }`}
      >
        <span className="flex items-center gap-2">
          <Tag size={14} className="shrink-0" />
          {refused
            ? `${appliedCoupon}: ${couponMessage(result.reason ?? '')}`
            : result
              ? `${appliedCoupon} applied (-${formatPrice(quote.discountAmount)})`
              : `Checking ${appliedCoupon}…`}
        </span>
        <button
          type="button"
          onClick={removeCouponCode}
          className="text-neutral-500 hover:text-black p-1 cursor-pointer"
          aria-label="Remove coupon"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) applyCouponCode(code.trim().toUpperCase());
        setCode('');
      }}
    >
      <input
        type="text"
        placeholder="Coupon code"
        aria-label="Coupon code"
        value={code}
        maxLength={40}
        onChange={(e) => setCode(e.target.value)}
        className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-[2px] uppercase placeholder:normal-case outline-hidden focus:border-black font-mono"
      />
      <button
        type="submit"
        className="bg-[#6A1B6D] hover:bg-[#521354] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-[2px] cursor-pointer"
      >
        Apply
      </button>
    </form>
  );
}
