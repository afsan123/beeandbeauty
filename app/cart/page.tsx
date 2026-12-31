'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, ArrowRight, ShieldCheck, Trash2, MessageCircle } from 'lucide-react';
import { useCart } from '../../store/cart';
import { CartLineItem } from '../../components/cart/CartLineItem';
import { FreeShippingBar } from '../../components/cart/FreeShippingBar';
import { CouponBox } from '../../components/cart/CouponBox';
import { QuoteTotals } from '../../components/cart/QuoteTotals';
import { useQuote } from '../../components/cart/useQuote';
import { orderWhatsAppUrl } from '../../lib/whatsapp';

export default function CartPage() {
  const { items, totals, updateQuantity, removeItem, clearCart, appliedCoupon } = useCart();
  const { quote, error, refresh } = useQuote(items, null, appliedCoupon);
  const hasProblems = quote?.items.some((line) => line.problem) ?? false;

  return (
    <main className="max-w-[1360px] mx-auto px-4 md:px-8 py-8 md:py-12">
      {/* Breadcrumbs */}
      <nav className="text-[11px] text-neutral-500 uppercase tracking-widest flex items-center gap-1.5 mb-6">
        <Link href="/" className="hover:text-black">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#111111] font-medium">Shopping Bag</span>
      </nav>

      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-wider text-[#111111] font-serif">
          Shopping Bag ({totals.itemCount} items)
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 px-4 bg-white border border-neutral-200 rounded-[2px] max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-[#FAF8F5] border border-[#EAE2D5] flex items-center justify-center mx-auto mb-4">
            <ShoppingBag size={28} className="text-[#C5A059]" />
          </div>
          <h2 className="text-base font-bold uppercase tracking-wider text-[#111111] font-serif mb-2">
            Your Bag Is Currently Empty
          </h2>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed mb-6">
            Looks like you haven&apos;t added any luxury cosmetics yet. Explore our bestsellers and find your signature shade.
          </p>
          <Link
            href="/shop/all"
            className="inline-block bg-[#111111] hover:bg-[#333333] text-white text-xs font-bold uppercase tracking-[0.12em] px-8 py-3.5 rounded-[2px] transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Items List */}
          <div className="lg:col-span-8 space-y-4">
            <FreeShippingBar subtotal={quote?.subtotal ?? totals.subtotal} threshold={quote?.freeShippingMin} />

            <div className="bg-white border border-neutral-200 rounded-[2px] p-4 sm:p-6 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100 text-xs font-bold uppercase tracking-wider text-neutral-500">
                <span>Items in your bag</span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="flex items-center gap-1 text-neutral-400 hover:text-[#C53030] transition-colors text-[11px] cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Clear All</span>
                </button>
              </div>

              <div className="divide-y divide-neutral-100">
                {items.map((item, index) => (
                  <CartLineItem
                    key={item.id}
                    item={item}
                    line={quote?.items[index]}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeItem}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Checkout CTA */}
          <div className="lg:col-span-4 bg-[#FAF8F5] border border-[#EAE2D5] rounded-[2px] p-6 space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111] pb-3 border-b border-[#EAE2D5]">
              Order Summary
            </h2>

            <CouponBox quote={quote} />

            <div className="pt-3 border-t border-[#EAE2D5]">
              <QuoteTotals quote={quote} error={error} onRetry={refresh} />
            </div>

            {hasProblems ? (
              <p role="alert" className="text-xs font-semibold text-[#C53030]">
                Remove or change the marked items to continue.
              </p>
            ) : (
              <Link
                href="/checkout"
                className="w-full flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-4 rounded-[2px] transition-all cursor-pointer shadow-sm active:scale-[0.99]"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={14} />
              </Link>
            )}

            <a
              href={orderWhatsAppUrl({
                items: items.map((i) => ({ title: i.title, shadeName: i.selectedShade?.name, quantity: i.quantity })),
                total: quote?.total ?? null,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 border border-[#25D366] text-[#111111] text-xs font-bold uppercase tracking-wider py-3 px-4 rounded-[2px]"
            >
              <MessageCircle size={14} className="text-[#25D366]" />
              <span>Order or ask on WhatsApp</span>
            </a>

            <div className="pt-2 text-center">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
                <ShieldCheck size={14} className="text-[#C5A059]" />
                Cash on delivery inside Dhaka
              </span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
