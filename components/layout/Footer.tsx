'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SocialLinks, WHATSAPP_HELLO } from './SocialLinks';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: 'Skincare', href: '/shop/skincare' },
      { label: 'All products', href: '/shop/all' },
      { label: 'Hair Care', href: '/shop/hair-care' },
      { label: 'Bath & Body', href: '/shop/bath-body' },
      { label: 'Offers', href: '/offers' },
    ],
  },
  {
    title: 'Customer care',
    links: [
      { label: 'Track order', href: '/track-order' },
      { label: 'Delivery policy', href: '/delivery-policy' },
      { label: 'Returns within 3 days', href: '/return-policy' },
      { label: 'Questions and answers', href: '/faq' },
      { label: 'Privacy', href: '/privacy-policy' },
      { label: 'Terms', href: '/terms' },
      { label: 'About us', href: '/about' },
    ],
  },
];

const LINK = 'flex min-h-11 items-center hover:text-white';
const HEADING = 'mb-1.5 font-serif text-[22px] font-bold text-white';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'joined' | string>('idle');

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      // Only say "subscribed" when it was saved.
      setStatus(res.ok && data.success ? 'joined' : data.message || 'That did not work. Please try again.');
    } catch {
      setStatus('That did not work. Please try again.');
    }
  };

  return (
    <footer className="bg-[#2D072F] pb-6 pt-12 text-[15px] text-[#eadfea]">
      <div className="mx-auto grid max-w-[1280px] gap-7 px-4 md:grid-cols-4 md:px-8">
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className={HEADING}>{column.title}</h2>
            {column.links.map((link) => (
              <Link key={link.href} href={link.href} className={LINK}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}

        <div>
          <h2 className={HEADING}>Contact us</h2>
          <a href="tel:+8801754502430" className={LINK}>+880 1754-502430</a>
          <a href={WHATSAPP_HELLO} target="_blank" rel="noopener noreferrer" className={LINK}>WhatsApp</a>
          <a href="mailto:beeandbeauty.bd@gmail.com" className={`${LINK} break-all`}>beeandbeauty.bd@gmail.com</a>
          <p>Online shop, Dhaka, Bangladesh</p>
        </div>

        <div>
          <h2 className={HEADING}>Follow</h2>
          <p>@beeandbeauty.online</p>
          <SocialLinks className="-ml-3" />
          <h2 className={`${HEADING} mt-4`}>Join the Bee Club</h2>
          <p>We email offers and new arrivals. Unsubscribe any time.</p>
          {status === 'joined' ? (
            <p role="status" className="mt-2 font-bold text-[#D4AF37]">You are subscribed.</p>
          ) : (
            <form onSubmit={subscribe} className="mt-2 flex flex-wrap gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                aria-label="Your email"
                className="min-h-11 min-w-40 flex-1 rounded-md bg-white px-3 text-[#2C2C2C]"
              />
              <button type="submit" disabled={status === 'sending'} className="min-h-11 cursor-pointer rounded-md bg-[#D4AF37] px-5 font-bold text-[#2D072F]">
                Join
              </button>
              {status !== 'idle' && status !== 'sending' && <p role="alert" className="w-full">{status}</p>}
            </form>
          )}
        </div>
      </div>
      <p className="mx-auto mt-8 max-w-[1280px] border-t border-white/10 px-4 pt-6 text-sm md:px-8">
        &copy; 2026 Bee &amp; Beauty &middot; beeandbeauty.online
      </p>
    </footer>
  );
}
