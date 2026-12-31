import type { DbRow } from '../supabase/row.ts';
import type { Offer } from '../../data/types.ts';
import { supabaseAdmin } from '../supabase/admin.ts';
import { revalidateStoreOffers } from './revalidateStore.ts';
import { toServiceError } from './serviceError.ts';

export interface LimitedOffer extends Offer {
  isActive: boolean;
  bannerImage?: string;
  createdAt?: string;
}

function mapOfferRow(row: DbRow): LimitedOffer {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description || '',
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    minSpend: row.min_spend ? Number(row.min_spend) : undefined,
    freeItemName: row.free_item_name || undefined,
    expiryNote: row.expiry_note || '',
    badge: row.badge || '',
    isActive: row.is_active !== false,
  };
}

function toRow(offer: Partial<LimitedOffer>): Record<string, unknown> {
  return {
    code: offer.code,
    title: offer.title,
    description: offer.description,
    discount_type: offer.discountType,
    discount_value: offer.discountValue,
    min_spend: offer.minSpend,
    free_item_name: offer.freeItemName,
    expiry_note: offer.expiryNote,
    badge: offer.badge,
    is_active: offer.isActive,
  };
}

export async function getAllOffers(): Promise<LimitedOffer[]> {
  const { data, error } = await supabaseAdmin.from('limited_offers').select('*').order('created_at');
  if (error) throw toServiceError(error, 'Loading offers');
  return data.map(mapOfferRow);
}

export async function getActiveOffers(): Promise<LimitedOffer[]> {
  const all = await getAllOffers();
  return all.filter((o) => o.isActive);
}

export async function createOffer(input: Omit<LimitedOffer, 'id'>): Promise<LimitedOffer> {
  const { data, error } = await supabaseAdmin.from('limited_offers').insert(toRow(input)).select().single();
  if (error) throw toServiceError(error, 'Saving the offer');
  revalidateStoreOffers(data.id, 'created');
  return mapOfferRow(data);
}

export async function updateOffer(id: string, updates: Partial<LimitedOffer>): Promise<LimitedOffer | null> {
  const { data, error } = await supabaseAdmin.from('limited_offers').update(toRow(updates)).eq('id', id).select().maybeSingle();
  if (error) throw toServiceError(error, 'Updating the offer');
  if (!data) return null;
  revalidateStoreOffers(id, 'updated');
  return mapOfferRow(data);
}

export async function deleteOffer(id: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('limited_offers').delete().eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Deleting the offer');
  if (data.length === 0) return false;
  revalidateStoreOffers(id, 'deleted');
  return true;
}
