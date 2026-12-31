import { supabaseAdmin } from '../supabase/admin.ts';
import { ServiceError } from './serviceError.ts';

export interface StoreSettings {
  dhakaFee: number;
  outsideFee: number;
  freeShippingMin: number | null;
  outsideAdvanceRequired: boolean;
  bkashNumber: string | null;
  nagadNumber: string | null;
  paymentInstructions: string | null;
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const { data, error } = await supabaseAdmin.from('store_settings').select('*').single();
  if (error) {
    console.error('[settings] load failed:', error.code, error.message);
    throw new ServiceError('Could not load store settings right now.', 503, error.code);
  }
  return {
    dhakaFee: Number(data.dhaka_fee),
    outsideFee: Number(data.outside_fee),
    freeShippingMin: data.free_shipping_min == null ? null : Number(data.free_shipping_min),
    outsideAdvanceRequired: data.outside_advance_required,
    bkashNumber: data.bkash_number || null,
    nagadNumber: data.nagad_number || null,
    paymentInstructions: data.payment_instructions || null,
  };
}
