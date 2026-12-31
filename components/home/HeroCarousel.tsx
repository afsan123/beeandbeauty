'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { BannerSlide } from '../../data/types';
import { MOTTO } from '../ui/Logo';

/** Shown until the team publishes its own slides. It makes no product claims. */
const BRAND_SLIDE: BannerSlide = {
  id: 'brand',
  title: MOTTO,
  subtitle: 'Skincare and beauty, ordered online and delivered across Bangladesh.',
  tagline: '',
  ctaText: 'Shop skincare',
  ctaHref: '/shop/skincare',
  secondaryCtaText: 'All products',
  secondaryCtaHref: '/shop/all',
  bgColor: 'from-[#4A104C] via-[#6A1B6D] to-[#360C38]',
  accentColor: '#D4AF37',
  bannerType: 'hero',
  isActive: true,
  sortOrder: 0,
};

const BUTTON = 'inline-flex min-h-11 items-center rounded-md px-6 font-bold';

export function HeroCarousel({ banners }: { banners: BannerSlide[] }) {
  const slides = banners.length > 0 ? banners : [BRAND_SLIDE];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const current = index % slides.length;
  const go = (step: number) => setIndex((i) => (i + step + slides.length) % slides.length);

  useEffect(() => {
    if (paused || slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      className="relative overflow-hidden bg-[#360C38] text-center text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const moved = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
        if (Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
      }}
    >
      <div className="grid">
        {slides.map((slide, i) => {
          const video = slide.mediaUrl && slide.mediaType === 'video';
          const Heading = i === 0 ? 'h1' : 'h2';
          return (
            <div
              key={slide.id}
              inert={i !== current}
              className={cn(
                'relative col-start-1 row-start-1 flex min-h-[500px] flex-col items-center justify-center gap-4 bg-gradient-to-br px-5 py-14 transition-opacity duration-500 md:min-h-[460px] md:px-16',
                slide.bgColor,
                i === current ? 'opacity-100' : 'opacity-0'
              )}
            >
              {video && <video src={slide.mediaUrl} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />}
              {slide.mediaUrl && !video && <img src={slide.mediaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              {slide.mediaUrl && <div className="absolute inset-0 bg-black" style={{ opacity: (slide.overlayOpacity ?? 50) / 100 }} />}
              {slide.tagline && (
                <p className="relative border border-[#D4AF37] px-3.5 py-1 text-sm font-bold uppercase tracking-[0.08em] text-[#D4AF37]">{slide.tagline}</p>
              )}
              <Heading className="relative max-w-[20ch] text-balance font-serif text-[clamp(32px,5vw,58px)] font-bold leading-tight text-white">
                {slide.title}
              </Heading>
              {slide.subtitle && <p className="relative max-w-[56ch]">{slide.subtitle}</p>}
              <div className="relative flex flex-wrap justify-center gap-3">
                <Link href={slide.ctaHref} className={`${BUTTON} bg-[#D4AF37] text-[#2D072F]`}>{slide.ctaText}</Link>
                {slide.secondaryCtaText && slide.secondaryCtaHref && (
                  <Link href={slide.secondaryCtaHref} className={`${BUTTON} border border-white`}>{slide.secondaryCtaText}</Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/50 md:grid">
            <ChevronLeft size={20} />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next slide" className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/50 md:grid">
            <ChevronRight size={20} />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            {slides.map((slide, i) => (
              <button key={slide.id} type="button" onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} aria-current={i === current} className="grid h-11 w-11 cursor-pointer place-items-center">
                <span className={cn('h-2 rounded-full', i === current ? 'w-6 bg-[#D4AF37]' : 'w-2 bg-white/45')} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
