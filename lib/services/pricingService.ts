import { supabaseAdmin } from '../supabase/admin.ts';
import { ServiceError } from './serviceError.ts';
import { getStoreSettings } from './storeSettings.ts';
import { toQuote, type Quote, type Zone } from '../quote.ts';

export interface CartLineInput {
  productId: string;
  shadeId?: string;
  quantity: number;
}

export const toRpcItems = (items: CartLineInput[]) =>
  items.map((item) => ({ product_id: item.productId, shade_id: item.shadeId, quantity: item.quantity }));

export async function quoteCart(items: CartLineInput[], zone: Zone | null = null, coupon: string | null = null): Promise<Quote> {
  const [{ data, error }, settings] = await Promise.all([
    supabaseAdmin.rpc('quote_cart', { p_items: toRpcItems(items), p_zone: zone, p_coupon: coupon }),
    getStoreSettings(),
  ]);
  if (error) {
    console.error('[pricing] quote_cart failed:', error.code, error.message);
    throw new ServiceError('Could not price your bag right now.', 503, error.code);
  }
  return toQuote(data, settings.freeShippingMin);
}
