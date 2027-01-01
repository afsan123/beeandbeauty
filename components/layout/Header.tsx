'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Menu, MessageCircle, Search, ShoppingBag, User } from 'lucide-react';
import { AnnouncementBar } from './AnnouncementBar';
import { MobileNav } from './MobileNav';
import { SearchPanel } from './SearchPanel';
import { WHATSAPP_HELLO } from './SocialLinks';
import { Logo } from '../ui/Logo';
import { useCart } from '../../store/cart';
import { useWishlist } from '../../store/wishlist';

export const NAV_LINKS = [
  { label: 'Skincare', href: '/shop/skincare' },
  { label: 'Hair Care', href: '/shop/hair-care' },
  { label: 'Bath & Body', href: '/shop/bath-body' },
  { label: 'All Products', href: '/shop/all' },
];

const ICON = 'relative grid h-11 w-[42px] place-items-center rounded-lg text-[#6A1B6D] hover:text-[#C2188B] cursor-pointer';
const COUNT = 'absolute right-0 top-0.5 min-w-[18px] rounded-full bg-[#C2188B] text-center text-[11px] font-bold leading-[18px] text-white';

export function Header() {
  const { totals, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [slim, setSlim] = useState(false);

  useEffect(() => {
    // Two thresholds so the header does not flicker at the boundary.
    const onScroll = () => setSlim((was) => (window.scrollY > 220 ? true : window.scrollY < 80 ? false : was));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#F0E6DD] bg-white">
      <AnnouncementBar />

      <div className={`mx-auto flex max-w-[1280px] items-center gap-1 px-4 md:gap-5 md:px-8 ${slim ? 'min-h-16' : 'min-h-[72px] md:min-h-[88px]'}`}>
        <div className="mr-auto min-w-0">
          <Logo variant="header" hideMotto={slim} />
        </div>

        <nav aria-label="Main" className="hidden gap-1 min-[1180px]:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center whitespace-nowrap px-2.5 font-bold hover:text-[#6A1B6D]">
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setSearchOpen((open) => !open)}
          className="hidden min-h-11 w-[210px] cursor-pointer items-center gap-2 rounded-full border border-[#cbb8cb] px-4 text-left text-[#6B5A6B] min-[1180px]:flex"
        >
          <Search size={18} /> Let&apos;s find yours
        </button>

        <div className="flex">
          <button type="button" onClick={() => setSearchOpen((open) => !open)} aria-label="Search" className={`${ICON} min-[1180px]:!hidden`}>
            <Search size={22} />
          </button>
          <a href={WHATSAPP_HELLO} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={`${ICON} max-[1179px]:!hidden`}>
            <MessageCircle size={22} />
          </a>
          <Link href="/account" aria-label="My account" className={`${ICON} max-[1179px]:!hidden`}>
            <User size={22} />
          </Link>
          <Link href="/wishlist" aria-label={`Wishlist (${wishlistCount} items)`} className={`${ICON} max-[419px]:!hidden`}>
            <Heart size={22} />
            {wishlistCount > 0 && <span className={COUNT}>{wishlistCount}</span>}
          </Link>
          <button type="button" onClick={openDrawer} aria-label={`Cart (${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`} className={ICON}>
            <ShoppingBag size={22} />
            {totals.itemCount > 0 && <span className={COUNT}>{totals.itemCount}</span>}
          </button>
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Menu" aria-expanded={menuOpen} className={`${ICON} min-[1180px]:!hidden`}>
            <Menu size={24} />
          </button>
        </div>
      </div>

      {searchOpen && <SearchPanel onClose={() => setSearchOpen(false)} />}
      <MobileNav isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
