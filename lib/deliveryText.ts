import { formatPrice } from './formatters.ts';
import type { StoreSettings } from './services/storeSettings.ts';

/** The public part of store settings: safe to hand to Client Components. */
export type DeliveryTerms = Pick<StoreSettings, 'dhakaFee' | 'outsideFee' | 'freeShippingMin' | 'outsideAdvanceRequired'>;

export function freeDeliverySummary({ freeShippingMin }: DeliveryTerms): string {
  return freeShippingMin ? `Free delivery on orders of ${formatPrice(freeShippingMin)} or more.` : '';
}

export function dhakaDelivery({ dhakaFee }: DeliveryTerms): string {
  return `${formatPrice(dhakaFee)}, cash on delivery`;
}

export function outsideDelivery({ outsideFee, outsideAdvanceRequired }: DeliveryTerms): string {
  return `${formatPrice(outsideFee)}${outsideAdvanceRequired ? ', delivery charge paid in advance' : ''}`;
}

export function deliverySummary(terms: DeliveryTerms): string {
  return `Inside Dhaka ${dhakaDelivery(terms)}. Outside Dhaka ${outsideDelivery(terms)}. ${freeDeliverySummary(terms)}`.trim();
}
