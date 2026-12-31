'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SocialLinks } from './SocialLinks';

const ANNOUNCEMENTS = [
  { text: 'Cash on delivery inside Dhaka', link: '/delivery-policy' },
  { text: 'Inside Dhaka 24 hours, outside Dhaka 48 hours', link: '/delivery-policy' },
  { text: 'Questions? Message us on WhatsApp', link: '/contact' },
];

export function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % ANNOUNCEMENTS.length), 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const current = ANNOUNCEMENTS[index];

  return (
    <div
      className="bg-[#6A1B6D] text-sm text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused((p) => !p)}
    >
      <div className="mx-auto grid min-h-[46px] max-w-[1280px] grid-cols-1 items-center px-4 md:grid-cols-[1fr_auto_1fr] md:px-8">
        <p className="truncate text-center md:col-start-2">
          <Link href={current.link} className="hover:text-[#D4AF37]">
            {current.text}
          </Link>
        </p>
        <SocialLinks className="hidden justify-end md:col-start-3 md:flex" />
      </div>
    </div>
  );
}
