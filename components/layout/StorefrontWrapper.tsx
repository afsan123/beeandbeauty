'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation.js';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';
import { CartDrawer } from '../cart/CartDrawer.tsx';
import { BackToTop } from './BackToTop.tsx';
import { FloatingWhatsApp } from '../ui/FloatingWhatsApp.tsx';

export function StorefrontWrapper({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HiddenOnAdmin>
        <Header />
        <CartDrawer />
      </HiddenOnAdmin>
      <div className="flex-1 w-full">{children}</div>
      <HiddenOnAdmin>
        <Footer />
        <BackToTop />
        <FloatingWhatsApp />
      </HiddenOnAdmin>
    </>
  );
}

/**
 * Only the chrome reads the path, so only the chrome needs a fallback: a page
 * regenerated after an edit has no path yet. Page content stays outside.
 */
function HiddenOnAdmin({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={children}>
      <UnlessAdmin>{children}</UnlessAdmin>
    </Suspense>
  );
}

function UnlessAdmin({ children }: { children: React.ReactNode }) {
  return usePathname()?.startsWith('/admin') ? null : <>{children}</>;
}
