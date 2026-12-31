'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation.js';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';
import { CartDrawer } from '../cart/CartDrawer.tsx';
import { BackToTop } from './BackToTop.tsx';
import { FloatingWhatsApp } from '../ui/FloatingWhatsApp.tsx';

export function StorefrontWrapper({ children }: { children: React.ReactNode }) {
  // A page regenerated after an edit has no URL yet, so it needs a fallback or it fails.
  return (
    <Suspense fallback={<Storefront>{children}</Storefront>}>
      <ByPath>{children}</ByPath>
    </Suspense>
  );
}

function ByPath({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin')) {
    return <div className="flex-1 w-full min-h-screen">{children}</div>;
  }
  return <Storefront>{children}</Storefront>;
}

function Storefront({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <CartDrawer />
      <div className="flex-1 w-full">{children}</div>
      <Footer />
      <BackToTop />
      <FloatingWhatsApp />
    </>
  );
}
