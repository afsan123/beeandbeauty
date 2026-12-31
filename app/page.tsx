import React from 'react';
import { HeroCarousel } from '../components/home/HeroCarousel';
import { ProductRail } from '../components/home/ProductRail';
import { SaleCampaign } from '../components/home/SaleCampaign';
import { BrandPicks } from '../components/home/BrandPicks';
import { ReviewHighlights } from '../components/home/ReviewHighlights';
import { SkinSchool } from '../components/home/SkinSchool';
import { StoryAndTrust } from '../components/home/StoryAndTrust';
import {
  getCachedActiveBanners,
  getCachedActiveTutorials,
  getCachedCampaign,
  getCachedCatalogProducts,
  getCachedDeliveryTerms,
  getCachedReviewHighlights,
} from '../lib/cache/storefront';
import { homeFallbackProducts } from '../lib/catalogQueries';

export const metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const [banners, products, campaign, reviews, lessons, terms] = await Promise.all([
    getCachedActiveBanners(),
    getCachedCatalogProducts(),
    getCachedCampaign(),
    getCachedReviewHighlights(),
    getCachedActiveTutorials(),
    getCachedDeliveryTerms(),
  ]);

  // Sections with nothing real to show render nothing.
  return (
    <main className="w-full">
      <HeroCarousel banners={banners.filter((b) => b.bannerType === 'hero')} />
      <ProductRail
        title="Just launched"
        products={products.filter((p) => p.isNewLaunch)}
        viewAllHref="/shop/all?badge=new"
        viewAllLabel="View all new arrivals"
      />
      <ProductRail
        title="Shop all"
        products={homeFallbackProducts(products)}
        limit={8}
        viewAllHref="/shop/all"
        viewAllLabel="View all products"
      />
      <SaleCampaign campaign={campaign} />
      <BrandPicks products={products} />
      <ReviewHighlights reviews={reviews} />
      <SkinSchool lessons={lessons} />
      <ProductRail
        title="Under ৳499 essentials"
        products={products.filter((p) => p.price <= 499)}
        viewAllHref="/shop/under499"
        viewAllLabel="Shop under ৳499"
      />
      <StoryAndTrust terms={terms} />
    </main>
  );
}
