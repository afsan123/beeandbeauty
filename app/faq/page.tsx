import React from 'react';
import { FaqContent } from '../../components/faq/FaqContent';
import { getCachedDeliveryTerms } from '../../lib/cache/storefront';

export default async function FaqPage() {
  return <FaqContent terms={await getCachedDeliveryTerms()} />;
}
