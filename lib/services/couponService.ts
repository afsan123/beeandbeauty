import type { DbRow } from '../supabase/row.ts';
// Coupon records for the admin panel. Discounts are calculated by the database (quote_cart).
import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';

export interface StoredCoupon {
  id?: string;
  code: string;
  discountType: 'percentage' | 'fixed' | 'free_shipping';
  discountValue: number;
  minSpend: number;
  maxDiscount: number | null;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt?: string;
}

const toCoupon = (row: DbRow): StoredCoupon => ({
  id: row.id,
  code: row.code,
  discountType: row.discount_type,
  discountValue: Number(row.discount_value),
  minSpend: Number(row.min_spend || 0),
  maxDiscount: row.max_discount ? Number(row.max_discount) : null,
  isActive: Boolean(row.is_active),
  expiresAt: row.expires_at,
  createdAt: row.created_at,
});

const matching = (codeOrId: string): [string, string] => {
  const clean = codeOrId.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)
    ? ['id', clean]
    : ['code', clean.toUpperCase()];
};

export async function getAllCoupons(): Promise<StoredCoupon[]> {
  const { data, error } = await supabaseAdmin.from('coupons').select('*').order('created_at', { ascending: false });
  if (error) throw toServiceError(error, 'Loading coupons');
  return data.map(toCoupon);
}

export async function createCoupon(payload: {
  code: string;
  discountType: 'percentage' | 'fixed' | 'free_shipping';
  discountValue: number;
  minSpend?: number;
  maxDiscount?: number | null;
  isActive?: boolean;
}): Promise<StoredCoupon> {
  const code = (payload.code || '').trim().toUpperCase();
  if (!code) throw new Error('Coupon code is required.');

  const { data, error } = await supabaseAdmin
    .from('coupons')
    .insert({
      code,
      discount_type: payload.discountType,
      discount_value: payload.discountValue,
      min_spend: payload.minSpend || 0,
      max_discount: payload.maxDiscount || null,
      is_active: payload.isActive !== false,
    })
    .select()
    .single();
  if (error) throw toServiceError(error, 'Saving the coupon');
  return toCoupon(data);
}

export async function toggleCouponStatus(codeOrId: string, isActive: boolean): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('coupons')
    .update({ is_active: isActive })
    .eq(...matching(codeOrId))
    .select('id');
  if (error) throw toServiceError(error, 'Updating the coupon');
  return data.length > 0;
}

export async function deleteCoupon(codeOrId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('coupons').delete().eq(...matching(codeOrId)).select('id');
  if (error) throw toServiceError(error, 'Deleting the coupon');
  return data.length > 0;
}
