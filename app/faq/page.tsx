import React from 'react';
import { FaqContent } from '../../components/faq/FaqContent';
import { getCachedDeliveryTerms } from '../../lib/cache/storefront';

export const metadata = { alternates: { canonical: '/faq' } };

export default async function FaqPage() {
  return <FaqContent terms={await getCachedDeliveryTerms()} />;
}
