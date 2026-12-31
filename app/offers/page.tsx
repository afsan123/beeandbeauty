import React from 'react';
import { OffersContent } from '../../components/offers/OffersContent';
import { getCachedDeliveryTerms } from '../../lib/cache/storefront';

export default async function OffersPage() {
  return <OffersContent terms={await getCachedDeliveryTerms()} />;
}
