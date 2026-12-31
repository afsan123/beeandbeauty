import type { DbRow } from '../supabase/row.ts';
import type { BannerSlide } from '../../data/types.ts';
import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';
import { revalidateStoreBanners } from './revalidateStore.ts';

export type { BannerSlide };

function mapBannerRow(row: DbRow): BannerSlide {
  const mediaUrl = row.media_url || row.image_url || undefined;
  return {
    id: row.id,
    tagline: row.tagline || '',
    title: row.title,
    subtitle: row.subtitle || '',
    ctaText: row.cta_text,
    ctaHref: row.cta_href,
    secondaryCtaText: row.secondary_cta_text,
    secondaryCtaHref: row.secondary_cta_href,
    bgColor: row.bg_color || 'from-[#4A104C] via-[#6A1B6D] to-[#360C38]',
    accentColor: row.accent_color || '#D4AF37',
    imageUrl: mediaUrl,
    mediaType: row.media_type && row.media_type !== 'none' ? row.media_type : mediaUrl ? 'image' : 'none',
    mediaUrl,
    overlayOpacity: typeof row.overlay_opacity === 'number' ? row.overlay_opacity : 50,
    bannerType: row.banner_type || 'hero',
    isActive: row.is_active !== false,
    sortOrder: row.sort_order || 0,
  };
}

function toRow(banner: Partial<BannerSlide>): Record<string, unknown> {
  const mediaUrl = banner.mediaUrl ?? banner.imageUrl;
  return {
    tagline: banner.tagline,
    title: banner.title,
    subtitle: banner.subtitle,
    cta_text: banner.ctaText,
    cta_href: banner.ctaHref,
    secondary_cta_text: banner.secondaryCtaText,
    secondary_cta_href: banner.secondaryCtaHref,
    bg_color: banner.bgColor,
    accent_color: banner.accentColor,
    image_url: mediaUrl,
    media_url: mediaUrl,
    media_type: banner.mediaType,
    overlay_opacity: banner.overlayOpacity,
    banner_type: banner.bannerType,
    is_active: banner.isActive,
    sort_order: banner.sortOrder,
  };
}

export async function getAllBanners(): Promise<BannerSlide[]> {
  const { data, error } = await supabaseAdmin.from('banners').select('*').order('sort_order', { ascending: true });
  if (error) throw toServiceError(error, 'Loading banners');
  return data.map(mapBannerRow);
}

export async function getActiveBanners(type?: 'hero' | 'promo' | 'announcement'): Promise<BannerSlide[]> {
  const all = await getAllBanners();
  return all.filter((b) => b.isActive && (!type || b.bannerType === type));
}

export async function createBanner(input: Omit<BannerSlide, 'id'>): Promise<BannerSlide> {
  const { data, error } = await supabaseAdmin.from('banners').insert(toRow(input)).select().single();
  if (error) throw toServiceError(error, 'Saving the banner');
  revalidateStoreBanners(data.id, 'created');
  return mapBannerRow(data);
}

export async function updateBanner(id: string, updates: Partial<BannerSlide>): Promise<BannerSlide | null> {
  const { data, error } = await supabaseAdmin.from('banners').update(toRow(updates)).eq('id', id).select().maybeSingle();
  if (error) throw toServiceError(error, 'Updating the banner');
  if (!data) return null;
  revalidateStoreBanners(id, 'updated');
  return mapBannerRow(data);
}

export async function deleteBanner(id: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('banners').delete().eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Deleting the banner');
  if (data.length === 0) return false;
  revalidateStoreBanners(id, 'deleted');
  return true;
}
