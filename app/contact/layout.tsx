import type { ReactNode } from 'react';

export const metadata = { title: 'Contact us | Bee & Beauty',
  description: 'Contact Bee & Beauty by WhatsApp, phone or email.',
  alternates: { canonical: '/contact' } };

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
