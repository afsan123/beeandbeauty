import { cacheLife, cacheTag } from 'next/cache.js';
import { STORE_TAGS } from './tags.ts';
import { getStoreSettings } from '../services/storeSettings.ts';
import type { DeliveryTerms } from '../deliveryText.ts';
import { getCurrentCampaign, getReviewHighlights } from '../services/homeService.ts';
import { getAllCatalogProducts } from '../services/productService.ts';
import { getAllCategories } from '../services/categoryService.ts';
import { getActiveBanners } from '../services/bannerService.ts';
import { getActiveOffers } from '../services/limitedOfferService.ts';
import { getActiveTutorials } from '../services/studioService.ts';

export async function getCachedCatalogProducts() {
  'use cache';
  cacheTag(STORE_TAGS.products, STORE_TAGS.catalog);
  cacheLife('max');
  return getAllCatalogProducts();
}

export async function getCachedCategories() {
  'use cache';
  cacheTag(STORE_TAGS.categories, STORE_TAGS.catalog);
  cacheLife('max');
  return getAllCategories();
}

export async function getCachedActiveBanners() {
  'use cache';
  cacheTag(STORE_TAGS.banners, STORE_TAGS.catalog);
  cacheLife('max');
  return getActiveBanners();
}

export async function getCachedActiveOffers() {
  'use cache';
  cacheTag(STORE_TAGS.offers, STORE_TAGS.catalog);
  cacheLife('max');
  return getActiveOffers();
}

export async function getCachedActiveTutorials() {
  'use cache';
  cacheTag(STORE_TAGS.tutorials);
  cacheLife('max');
  return getActiveTutorials();
}

export async function getCachedDeliveryTerms(): Promise<DeliveryTerms> {
  'use cache';
  cacheTag(STORE_TAGS.settings);
  cacheLife('max');
  const { dhakaFee, outsideFee, freeShippingMin, outsideAdvanceRequired } = await getStoreSettings();
  return { dhakaFee, outsideFee, freeShippingMin, outsideAdvanceRequired };
}

export async function getCachedCampaign() {
  'use cache';
  cacheTag(STORE_TAGS.offers, STORE_TAGS.catalog);
  // A campaign ends by the clock, not only by an admin edit.
  cacheLife('minutes');
  return getCurrentCampaign();
}

export async function getCachedReviewHighlights() {
  'use cache';
  cacheTag(STORE_TAGS.reviews);
  cacheLife('minutes');
  return getReviewHighlights();
}
