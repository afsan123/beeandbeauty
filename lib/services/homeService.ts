import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';
import { getActiveOffers } from './limitedOfferService.ts';

export interface Campaign {
  code: string;
  title: string;
  description: string;
  minSpend: number;
  endsAt: string | null;
}

/** The first public offer whose code the cart will actually accept today. */
export async function getCurrentCampaign(now = new Date()): Promise<Campaign | null> {
  const offers = await getActiveOffers();
  if (offers.length === 0) return null;

  const { data, error } = await supabaseAdmin
    .from('coupons')
    .select('code, min_spend, starts_at, expires_at, usage_limit, used_count')
    .eq('is_active', true)
    .in('code', offers.map((o) => o.code));
  if (error) throw toServiceError(error, 'Loading the campaign');

  const live = new Map(
    data
      .filter((c) => (!c.starts_at || new Date(c.starts_at) <= now) && (!c.expires_at || new Date(c.expires_at) > now))
      .filter((c) => c.usage_limit === null || c.used_count < c.usage_limit)
      .map((c) => [c.code, c])
  );
  const offer = offers.find((o) => live.has(o.code));
  if (!offer) return null;
  const coupon = live.get(offer.code)!;

  return {
    code: offer.code,
    title: offer.title,
    description: offer.description,
    minSpend: Number(coupon.min_spend ?? 0),
    endsAt: coupon.expires_at,
  };
}

export interface ReviewHighlight {
  id: string;
  authorName: string;
  area: string | null;
  rating: number;
  comment: string;
  createdAt: string;
  sourceUrl: string | null;
  productTitle: string;
  productSlug: string;
}

/** Approved reviews only. Contact details are never selected. */
export async function getReviewHighlights(limit = 3): Promise<ReviewHighlight[]> {
  const { data, error } = await supabaseAdmin
    .from('product_reviews')
    .select('id, product_id, author_name, reviewer_area, rating, comment, created_at, source_url')
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw toServiceError(error, 'Loading reviews');
  if (data.length === 0) return [];

  const products = await supabaseAdmin
    .from('products')
    .select('id, slug, title')
    .in('id', data.map((r) => r.product_id));
  if (products.error) throw toServiceError(products.error, 'Loading reviews');
  const byId = new Map(products.data.map((p) => [p.id, p]));

  return data.flatMap((r) => {
    const product = byId.get(r.product_id);
    if (!product) return [];
    return [{
      id: r.id,
      authorName: r.author_name,
      area: r.reviewer_area,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
      sourceUrl: r.source_url,
      productTitle: product.title,
      productSlug: product.slug,
    }];
  });
}
