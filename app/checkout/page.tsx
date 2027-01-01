'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  ArrowLeft,
  ShoppingBag,
  MessageCircle,
} from 'lucide-react';
import { useCart } from '../../store/cart';
import { CheckoutSteps } from '../../components/checkout/CheckoutSteps';
import { AddressForm, ShippingFormData } from '../../components/checkout/AddressForm';
import { OrderSummary } from '../../components/checkout/OrderSummary';
import { toLines, useQuote } from '../../components/cart/useQuote';
import { CouponBox } from '../../components/cart/CouponBox';
import { formatPrice } from '../../lib/formatters';
import { couponToSend, type Zone } from '../../lib/quote';
import { parseOrderInput, type FieldErrors, type OrderInput } from '../../lib/validation/order';
import { orderWhatsAppUrl } from '../../lib/whatsapp';
import type { PlacedOrder } from '../../lib/services/checkoutService';
import { placeOrder } from './actions';

type Wallet = 'bkash' | 'nagad';
type PaymentNumbers = {
  bkash: string | null;
  nagad: string | null;
  instructions: string | null;
  dhakaFee?: number;
  outsideFee?: number;
};

const ATTEMPT_KEY = 'bee_checkout_attempt';

/** An order that was sent but never answered is resent exactly, so it cannot be placed twice. */
function readAttempt(fingerprint: string): OrderInput | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ATTEMPT_KEY) || 'null');
    return saved?.fingerprint === fingerprint ? saved.input : null;
  } catch {
    return null;
  }
}

function saveAttempt(fingerprint: string | null, input?: OrderInput) {
  try {
    if (fingerprint) sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify({ fingerprint, input }));
    else sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

const primaryButton =
  'bg-[#6A1B6D] hover:bg-[#521354] disabled:bg-neutral-400 text-white text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-8 rounded-[2px] transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md';
const backButton =
  'flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-[#6A1B6D] cursor-pointer disabled:opacity-50';
const choice = (selected: boolean) =>
  `flex items-start gap-3 p-4 border rounded-[2px] cursor-pointer transition-colors ${
    selected ? 'border-[#6A1B6D] bg-[#FFF9F5]' : 'border-[#F0E6DD] bg-white hover:border-[#6A1B6D]/40'
  }`;

const ZONES: { value: Zone; title: string }[] = [
  { value: 'dhaka', title: 'Inside Dhaka (target 24 hours)' },
  { value: 'outside', title: 'Outside Dhaka (target 48 hours)' },
];

function Confirmation({ order, address, onDone }: { order: PlacedOrder; address: string; onDone: () => void }) {
  const { quote } = order;
  const whatsapp = orderWhatsAppUrl({
    orderNumber: order.orderNumber,
    items: quote.items.map((i) => ({ title: i.title, shadeName: i.shadeName, quantity: i.quantity })),
    total: quote.total,
  });
  const row = 'flex justify-between gap-3 border-b border-[#F0E6DD] pb-2';

  return (
    <main className="max-w-2xl mx-auto px-4 py-16 text-center font-sans">
      <div className="w-16 h-16 rounded-full bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center mx-auto mb-4 border border-[#C8E6C9]">
        <CheckCircle2 size={36} />
      </div>
      <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-wider text-[#6A1B6D] font-serif mb-2">
        Order received
      </h1>
      <p className="text-xs md:text-sm text-[#666666] max-w-md mx-auto leading-relaxed mb-6">
        Your order number is <strong>{order.orderNumber}</strong>. Keep it to track your order. Our team will
        contact you to confirm it.
        {order.emailSent && ' We also emailed you a link to see it in your account.'}
      </p>

      <div className="bg-[#FFF9F5] border border-[#F0E6DD] rounded-[2px] p-6 text-left text-xs space-y-3 mb-8 max-w-lg mx-auto">
        {quote.items.map((item, index) => (
          <div key={index} className={row}>
            <span>
              {item.quantity} × {item.title}
              {item.shadeName ? ` (${item.shadeName})` : ''}
            </span>
            <span className="font-semibold">{formatPrice(item.lineTotal ?? 0)}</span>
          </div>
        ))}
        {quote.discountAmount > 0 && (
          <div className={row}>
            <span>Discount</span>
            <span>-{formatPrice(quote.discountAmount)}</span>
          </div>
        )}
        <div className={row}>
          <span>Delivery</span>
          <span>{quote.shippingFee ? formatPrice(quote.shippingFee) : 'FREE'}</span>
        </div>
        <div className={`${row} font-bold text-[#6A1B6D]`}>
          <span>Total</span>
          <span>{formatPrice(quote.total ?? 0)}</span>
        </div>
        {!!quote.payNow && (
          <div className={row}>
            <span>Delivery charge sent (we will check it)</span>
            <span>{formatPrice(quote.payNow)}</span>
          </div>
        )}
        <div className={row}>
          <span>Pay on delivery</span>
          <span className="font-semibold">{formatPrice(quote.payOnDelivery ?? 0)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-neutral-500">Delivering to</span>
          <span className="font-medium text-right">{address}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider py-3.5 px-6 rounded-[2px]"
        >
          <MessageCircle size={15} />
          <span>Send order on WhatsApp</span>
        </a>
        <Link
          href={`/track-order?orderNumber=${order.orderNumber}`}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-[#6A1B6D] text-[#6A1B6D] text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-6 rounded-[2px]"
        >
          <Truck size={15} />
          <span>Track order</span>
        </Link>
        <Link
          href="/shop/all"
          onClick={onDone}
          className="w-full sm:w-auto inline-flex items-center justify-center border border-neutral-300 text-neutral-700 text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-6 rounded-[2px]"
        >
          Continue shopping
        </Link>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  const { items, appliedCoupon, clearCart, removeItem } = useCart();

  const [currentStep, setCurrentStep] = useState(1);
  const [shippingData, setShippingData] = useState<ShippingFormData | null>(null);
  const [zone, setZone] = useState<Zone | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [txnId, setTxnId] = useState('');
  const [numbers, setNumbers] = useState<PaymentNumbers | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const { quote, error, refresh } = useQuote(items, zone, appliedCoupon, !placed);
  const payNow = quote?.payNow ?? 0;
  const hasProblems = quote?.items.some((line) => line.problem) ?? false;
  const couponRefused = quote?.coupon && !quote.coupon.applied ? quote.coupon : null;

  const startOver = () => {
    setPlaced(null);
    setCurrentStep(1);
    setShippingData(null);
    setZone(null);
    setWallet(null);
    setTxnId('');
    setSubmitError(null);
    setFieldErrors({});
  };

  // A new bag after an order starts a new checkout (state adjusted during render).
  if (placed && items.length > 0 && placed.quote.items.length > 0 && !isSubmitting) startOver();

  const loadNumbers = async () => {
    try {
      const res = await fetch('/api/store-settings');
      if (res.ok) setNumbers(await res.json());
    } catch {
      // The WhatsApp option stays available.
    }
  };

  // Each step starts at the top, clear of the sticky header.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentStep]);

  const handlePlaceOrder = async () => {
    if (!shippingData || !zone) return;
    setSubmitError(null);

    const current = {
      customerName: shippingData.fullName,
      customerPhone: shippingData.phone,
      customerEmail: shippingData.email,
      streetAddress: shippingData.streetAddress,
      district: shippingData.district,
      notes: shippingData.orderNotes,
      zone,
      advanceMethod: payNow ? wallet : undefined,
      advanceTxnId: payNow ? txnId.trim() : undefined,
      couponCode: couponToSend(quote),
      items: toLines(items),
    };
    const fingerprint = JSON.stringify({ ...current, couponCode: appliedCoupon });
    let input = readAttempt(fingerprint);
    if (!input) {
      if (!quote || quote.total == null) return;
      const parsed = parseOrderInput(
        { ...current, idempotencyKey: crypto.randomUUID(), expectedTotal: quote.total },
        { advanceDue: payNow > 0 }
      );
      if (!parsed.ok) {
        setFieldErrors(parsed.fieldErrors);
        setSubmitError(Object.values(parsed.fieldErrors)[0]);
        return;
      }
      input = parsed.data;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    saveAttempt(fingerprint, input);
    try {
      const result = await placeOrder(input);
      if (result.ok) {
        saveAttempt(null);
        clearCart();
        setPlaced(result.data);
        window.scrollTo(0, 0);
        return;
      }
      // 'failed' and 'limited' leave the outcome unknown or untried: keep the attempt.
      if (result.code !== 'failed' && result.code !== 'limited') {
        saveAttempt(null);
        refresh();
      }
      setFieldErrors(result.fieldErrors ?? {});
      setSubmitError(
        result.code === 'total_changed' && result.quote?.total != null
          ? `The total is now ${formatPrice(result.quote.total)}. Please check it and place your order again.`
          : result.message
      );
    } catch {
      setSubmitError('No reply from the store. Check your connection and press Place order again; you will not be charged twice.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (placed && items.length === 0) {
    return (
      <Confirmation
        order={placed}
        address={[shippingData?.streetAddress, shippingData?.district].filter(Boolean).join(', ')}
        onDone={startOver}
      />
    );
  }

  if (items.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center font-sans">
        <div className="w-14 h-14 rounded-full bg-[#FFF9F5] border border-[#F0E6DD] flex items-center justify-center mx-auto mb-4">
          <ShoppingBag size={24} className="text-[#D4AF37]" />
        </div>
        <h1 className="text-xl font-bold uppercase tracking-wider text-[#6A1B6D] font-serif mb-2">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-6 leading-relaxed">
          Add a product to your bag before checking out.
        </p>
        <Link
          href="/shop/all"
          className="inline-block bg-[#6A1B6D] hover:bg-[#521354] text-white text-xs font-bold uppercase tracking-wider py-3 px-6 rounded-[2px] transition-colors"
        >
          Explore Collection
        </Link>
      </main>
    );
  }

  const walletNumber = wallet ? numbers?.[wallet] : null;
  const noWallets = numbers !== null && !numbers.bkash && !numbers.nagad;
  const needsAdvance = payNow > 0;
  const bagWhatsApp = orderWhatsAppUrl({
    items: items.map((i) => ({ title: i.title, shadeName: i.selectedShade?.name, quantity: i.quantity })),
    total: quote?.total,
  });

  return (
    <main className="min-h-screen bg-[#FFF9F5] pb-16 font-sans">
      <CheckoutSteps
        currentStep={currentStep}
        onStepClick={(step) => {
          if (step < currentStep) setCurrentStep(step);
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-[2px] border border-[#F0E6DD] shadow-2xs">
            {currentStep === 1 && (
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-[#6A1B6D] font-serif pb-3 mb-6 border-b border-[#F0E6DD]">
                  Step 1: Your details
                </h2>
                <AddressForm
                  initialValues={shippingData || undefined}
                  onSubmit={(data) => {
                    setShippingData(data);
                    setCurrentStep(2);
                    loadNumbers();
                  }}
                />
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <h2 className="text-base font-bold uppercase tracking-wider text-[#6A1B6D] font-serif pb-3 border-b border-[#F0E6DD]">
                  Step 2: Delivery area
                </h2>
                <fieldset className="space-y-3">
                  <legend className="sr-only">Delivery area</legend>
                  {ZONES.map(({ value, title }) => (
                    <label key={value} className={choice(zone === value)}>
                      <input
                        type="radio"
                        name="zone"
                        checked={zone === value}
                        onChange={() => setZone(value)}
                        className="mt-1 accent-[#6A1B6D]"
                      />
                      <span className="flex-1">
                        <span className="flex justify-between gap-3 text-xs font-bold uppercase tracking-wider text-[#6A1B6D]">
                          <span>{title}</span>
                          {(() => {
                            const fee =
                              zone === value && quote?.shippingFee != null
                                ? quote.shippingFee
                                : value === 'dhaka' ? numbers?.dhakaFee : numbers?.outsideFee;
                            return fee == null ? null : <span>{fee === 0 ? 'FREE' : formatPrice(fee)}</span>;
                          })()}
                        </span>
                        <span className="block text-[11px] text-[#666666] mt-1">
                          {value === 'dhaka'
                            ? 'Pay cash when your parcel arrives.'
                            : 'The delivery charge is paid first; the products are paid on delivery.'}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <div className="flex items-center justify-between pt-4 border-t border-[#F0E6DD]">
                  <button type="button" onClick={() => setCurrentStep(1)} className={backButton}>
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={!zone}
                    onClick={() => {
                      setCurrentStep(3);
                      if (zone === 'outside') loadNumbers();
                    }}
                    className={primaryButton}
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <h2 className="text-base font-bold uppercase tracking-wider text-[#6A1B6D] font-serif pb-3 border-b border-[#F0E6DD]">
                  Step 3: Payment
                </h2>

                {shippingData && (
                  <div className="rounded-[2px] border border-[#F0E6DD] bg-[#FFF9F5] p-4 text-xs leading-relaxed">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold uppercase tracking-wider text-[#6A1B6D]">Delivering to</h3>
                      <button type="button" disabled={isSubmitting} onClick={() => setCurrentStep(1)} className="cursor-pointer font-bold text-[#6A1B6D] underline">
                        Edit
                      </button>
                    </div>
                    <p className="mt-1 break-words">
                      {shippingData.fullName} · {shippingData.phone}
                      <br />
                      {[shippingData.streetAddress, shippingData.district].filter(Boolean).join(', ')}
                      <br />
                      {zone === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}
                    </p>
                  </div>
                )}

                <CouponBox quote={quote} />

                {needsAdvance ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#2C2C2C] leading-relaxed">
                      The delivery charge of <strong>{formatPrice(payNow)}</strong> is paid in advance
                      {noWallets ? '' : '. Send it first, then enter the transaction ID'}. You pay{' '}
                      {formatPrice(quote?.payOnDelivery ?? 0)} when your parcel arrives.
                    </p>
                    {noWallets ? (
                      <p className="text-xs text-[#666666]">
                        We take outside-Dhaka orders on WhatsApp for now. Send us your bag and we will reply with
                        payment details.
                      </p>
                    ) : (
                      <>
                        <fieldset className="grid grid-cols-2 gap-3">
                          <legend className="sr-only">Send with</legend>
                          {(['bkash', 'nagad'] as const)
                            .filter((w) => numbers?.[w])
                            .map((w) => (
                              <label key={w} className={choice(wallet === w)}>
                                <input
                                  type="radio"
                                  name="wallet"
                                  checked={wallet === w}
                                  onChange={() => setWallet(w)}
                                  className="mt-0.5 accent-[#6A1B6D]"
                                />
                                <span className="text-xs font-bold">{w === 'bkash' ? 'bKash' : 'Nagad'}</span>
                              </label>
                            ))}
                        </fieldset>
                        {walletNumber && (
                          <p className="text-xs">
                            Send to <strong className="font-mono">{walletNumber}</strong>.
                            {numbers?.instructions && ` ${numbers.instructions}`}
                          </p>
                        )}
                        {fieldErrors.advanceMethod && (
                          <p className="text-[11px] text-[#C53030]">{fieldErrors.advanceMethod}</p>
                        )}
                        <label className="block">
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
                            Transaction ID *
                          </span>
                          <input
                            type="text"
                            value={txnId}
                            maxLength={60}
                            onChange={(e) => setTxnId(e.target.value)}
                            className="w-full px-3 py-2.5 text-xs font-mono bg-white border border-neutral-300 rounded-[2px]"
                          />
                          {fieldErrors.advanceTxnId && (
                            <span className="block text-[11px] text-[#C53030] mt-1">{fieldErrors.advanceTxnId}</span>
                          )}
                        </label>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="p-4 border border-[#6A1B6D] bg-[#FFF9F5] rounded-[2px] flex items-start gap-3">
                    <ShieldCheck size={16} className="text-[#D4AF37] shrink-0 mt-0.5" />
                    <p className="text-xs">
                      <strong>Cash on delivery.</strong> Pay when your parcel arrives.
                    </p>
                  </div>
                )}

                {couponRefused && (
                  <p role="alert" className="text-xs text-[#C53030]">
                    Your order will be placed without the code {couponRefused.code}.
                  </p>
                )}
                {submitError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-[2px]">
                    {submitError}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F0E6DD]">
                  <button type="button" disabled={isSubmitting} onClick={() => setCurrentStep(2)} className={backButton}>
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  {needsAdvance && noWallets ? (
                    <a href={bagWhatsApp} target="_blank" rel="noopener noreferrer" className={primaryButton}>
                      Order on WhatsApp
                    </a>
                  ) : (
                    <button
                      type="button"
                      // A pending, unanswered order may always be resent.
                      disabled={isSubmitting}
                      onClick={handlePlaceOrder}
                      className={primaryButton}
                    >
                      {isSubmitting
                        ? 'Placing order…'
                        : quote?.total != null
                          ? `Place order (${formatPrice(quote.total)})`
                          : 'Place order'}
                    </button>
                  )}
                </div>
                {hasProblems && (
                  <p className="text-xs text-[#C53030]">Remove or change the marked items first.</p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <OrderSummary items={items} quote={quote} error={error} onRetry={refresh} onRemove={removeItem} />
          </div>
        </div>
      </div>
    </main>
  );
}
