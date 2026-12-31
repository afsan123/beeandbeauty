'use client';

import React from 'react';
import Link from 'next/link';
import { Drawer } from '../ui/Drawer';
import { SocialLinks, WHATSAPP_HELLO } from './SocialLinks';

export interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

const LINKS = [
  { label: 'Skincare', href: '/shop/skincare' },
  { label: 'All Products', href: '/shop/all' },
  { label: 'Under ৳499', href: '/shop/under499' },
  { label: 'Offers', href: '/offers' },
  { label: 'My account', href: '/account' },
  { label: 'Wishlist', href: '/wishlist' },
  { label: 'Track order', href: '/track-order' },
  { label: 'Delivery policy', href: '/delivery-policy' },
  { label: 'Contact us', href: '/contact' },
];

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} side="right" width="w-[86vw] max-w-[320px]" title="Menu">
      <nav aria-label="Menu" className="flex flex-col">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} onClick={onClose} className="flex min-h-12 items-center border-b border-[#F0E6DD] font-bold">
            {link.label}
          </Link>
        ))}
        <a href={WHATSAPP_HELLO} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center border-b border-[#F0E6DD] font-bold">
          WhatsApp
        </a>
        <p className="pt-4 text-sm">
          <a href="tel:+8801754502430">+880 1754-502430</a>
          <br />
          <a href="mailto:beeandbeauty.bd@gmail.com">beeandbeauty.bd@gmail.com</a>
        </p>
        <SocialLinks className="pt-2 text-[#6A1B6D]" />
      </nav>
    </Drawer>
  );
}
