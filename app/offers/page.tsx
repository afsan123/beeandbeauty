import React from 'react';
import { OffersContent } from '../../components/offers/OffersContent';
import { getCachedActiveOffers, getCachedDeliveryTerms } from '../../lib/cache/storefront';

export const metadata = {
  title: 'Offers | Bee & Beauty',
  description: 'Current promo codes and delivery charges at Bee & Beauty.',
  alternates: { canonical: '/offers' },
};

export default async function OffersPage() {
  const [terms, offers] = await Promise.all([getCachedDeliveryTerms(), getCachedActiveOffers()]);
  return <OffersContent terms={terms} initialOffers={offers} />;
}
