import React from 'react';
import { cn } from '../../lib/cn';

export const WHATSAPP_HELLO = 'https://wa.me/8801754502430?text=Hello%20Bee%20%26%20Beauty';

const LINKS = [
  { name: 'Instagram', href: 'https://www.instagram.com/beeandbeauty.online/', path: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.6h.01' },
  { name: 'Facebook', href: 'https://www.facebook.com/BeeandBeauty', path: 'M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z' },
  { name: 'TikTok', href: 'https://www.tiktok.com/@beeandbeauty.online', path: 'M14 3v11.5a4 4 0 1 1-4-4M14 3c.4 2.8 2.4 4.6 5 5' },
  { name: 'WhatsApp', href: WHATSAPP_HELLO, path: 'M4 20l1.4-4A8 8 0 1 1 8.6 18.8zM9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.4-2-1.400-2.5-2.500l1-1-1-2z' },
];

export function SocialLinks({ className }: { className?: string }) {
  return (
    <ul className={cn('flex items-center', className)}>
      {LINKS.map((link) => (
        <li key={link.name}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.name}
            className="grid h-11 w-11 place-items-center rounded-md hover:text-[#D4AF37]"
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={link.path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
