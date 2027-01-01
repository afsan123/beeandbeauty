'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '../../lib/cn';

export interface LogoProps {
  variant?: 'header' | 'footer' | 'full' | 'symbol';
  className?: string;
  linkToHome?: boolean;
  hideMotto?: boolean;
}

export const MOTTO = 'Bee You! Be Beauty — Nature, Refined.';

export function Logo({
  variant = 'header',
  className,
  linkToHome = true,
  hideMotto = false,
}: LogoProps) {
  const content = (() => {
    switch (variant) {
      case 'full':
        return (
          <div className={cn('flex flex-col items-center text-center', className)}>
            <div className="relative w-36 h-36 md:w-44 md:h-44">
              <Image
                src="/images/logo.png"
                alt="Bee & Beauty - Nature, refined."
                fill
                priority
                className="object-contain"
                sizes="(max-width: 768px) 144px, 176px"
              />
            </div>
          </div>
        );

      case 'footer':
        return (
          <div className={cn('flex flex-col items-start gap-3', className)}>
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-full overflow-hidden bg-white/95 p-1 border border-[#D4AF37]/50 shadow-sm">
                <Image
                  src="/images/logo.png"
                  alt="Bee & Beauty Emblem"
                  fill
                  className="object-contain scale-110"
                  sizes="48px"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-lg tracking-[0.16em] uppercase font-bold text-white leading-tight">
                  <span className="text-[#FCE4EC]">BEE</span>{' '}
                  <span className="text-[#D4AF37]">&amp;</span>{' '}
                  <span className="text-white">BEAUTY</span>
                </span>
                <span className="mt-0.5 text-xs text-[#D4AF37]">{MOTTO}</span>
              </div>
            </div>
          </div>
        );

      case 'symbol':
        return (
          <div className={cn('relative w-10 h-10', className)}>
            <Image
              src="/images/logo.png"
              alt="Bee & Beauty Emblem"
              fill
              className="object-contain"
              sizes="40px"
            />
          </div>
        );

      case 'header':
      default:
        // The whole supplied logo file: it is never cropped or redrawn.
        return (
          <div className={cn('flex items-center gap-1.5 md:gap-2.5', className)}>
            <div className="relative h-9 w-9 shrink-0 min-[360px]:h-11 min-[360px]:w-11 md:h-16 md:w-16">
              <Image src="/images/logo.png" alt="" fill priority className="object-contain" sizes="64px" />
            </div>
            <div className="min-w-0 text-left">
              <span className="block whitespace-nowrap font-serif text-base font-bold leading-tight text-[#6A1B6D] min-[360px]:text-lg md:text-2xl">
                BEE &amp; BEAUTY
              </span>
              {!hideMotto && <span className="hidden sm:block min-[1180px]:max-[1279px]:hidden text-[11px] leading-snug text-[#6B5A6B] md:text-[13px]">{MOTTO}</span>}
            </div>
          </div>
        );
    }
  })();

  if (linkToHome) {
    return (
      <Link href="/" aria-label="Bee & Beauty home" className="inline-block">
        {content}
      </Link>
    );
  }

  return content;
}
