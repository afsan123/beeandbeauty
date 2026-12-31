import { supabaseAdmin } from '../supabase/admin.ts';
import { parseReview } from '../validation/publicForms.ts';
import { toServiceError } from './serviceError.ts';

export interface StoredReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  shadeUsed?: string;
  comment: string;
  isVerifiedBuyer: boolean;
  createdAt: string;
}

export interface AdminReview extends StoredReview {
  isApproved: boolean;
}

interface ReviewRow {
  id: string;
  product_id: string;
  author_name: string;
  rating: number;
  shade_used: string | null;
  comment: string;
  is_verified_buyer: boolean | null;
  is_approved: boolean | null;
  created_at: string;
}

function mapReviewRow(r: ReviewRow): StoredReview {
  return {
    id: r.id,
    productId: r.product_id,
    authorName: r.author_name,
    rating: Number(r.rating),
    shadeUsed: r.shade_used || undefined,
    comment: r.comment,
    isVerifiedBuyer: Boolean(r.is_verified_buyer),
    createdAt: r.created_at,
  };
}

/** Only a signed-in customer's own order proves a purchase. Typed contact details prove nothing. */
async function hasPurchasedProduct(productId: string, customerId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('id, order_items!inner(product_id)')
    .eq('customer_id', customerId)
    .eq('order_items.product_id', productId)
    .neq('order_status', 'cancelled')
    .limit(1);
  if (error) throw toServiceError(error, 'Saving your review');
  return data.length > 0;
}

export async function getReviews(productId: string): Promise<{
  reviews: StoredReview[];
  averageRating: number;
  totalCount: number;
}> {
  const { data, error } = await supabaseAdmin
    .from('product_reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('is_approved', true)
    .order('created_at', { ascending: false });
  if (error) throw toServiceError(error, 'Loading reviews');

  const reviews = data.map(mapReviewRow);
  const totalCount = reviews.length;
  const sumRatings = reviews.reduce((acc, r) => acc + r.rating, 0);
  // No reviews means no rating — never default to a fake 5 stars.
  const averageRating = totalCount > 0 ? Number((sumRatings / totalCount).toFixed(1)) : 0;

  return { reviews, averageRating, totalCount };
}

/** Saved unapproved: it is shown only after the team approves it. */
export async function createReview(payload: unknown, customerId?: string | null): Promise<StoredReview> {
  const input = parseReview((payload ?? {}) as Record<string, unknown>);
  const verified = customerId ? await hasPurchasedProduct(input.productId, customerId) : false;

  const { data, error } = await supabaseAdmin
    .from('product_reviews')
    .insert({
      product_id: input.productId,
      author_name: input.authorName,
      rating: input.rating,
      shade_used: input.shadeUsed,
      comment: input.comment,
      is_verified_buyer: verified,
      is_approved: false,
    })
    .select()
    .single();
  if (error) throw toServiceError(error, 'Saving your review', 'This product no longer exists.');
  return mapReviewRow(data);
}

export async function getAllReviews(): Promise<AdminReview[]> {
  const { data, error } = await supabaseAdmin
    .from('product_reviews')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw toServiceError(error, 'Loading reviews');
  return data.map((r: ReviewRow) => ({ ...mapReviewRow(r), isApproved: Boolean(r.is_approved) }));
}

/** Returns false when the review no longer exists. */
export async function updateReview(id: string, changes: { isVerified?: boolean; isApproved?: boolean }): Promise<boolean> {
  const row: Record<string, boolean> = {};
  if (changes.isVerified !== undefined) row.is_verified_buyer = changes.isVerified;
  if (changes.isApproved !== undefined) row.is_approved = changes.isApproved;
  const { data, error } = await supabaseAdmin.from('product_reviews').update(row).eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Updating the review');
  return data.length > 0;
}

export async function deleteReview(id: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('product_reviews').delete().eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Deleting the review');
  return data.length > 0;
}
