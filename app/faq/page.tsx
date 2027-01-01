import React from 'react';
import { FaqContent } from '../../components/faq/FaqContent';
import { getCachedDeliveryTerms } from '../../lib/cache/storefront';

export const metadata = {
  title: 'Questions and answers | Bee & Beauty',
  description: 'Answers about delivery, payment and returns at Bee & Beauty.',
  alternates: { canonical: '/faq' },
};

export default async function FaqPage() {
  return <FaqContent terms={await getCachedDeliveryTerms()} />;
}
