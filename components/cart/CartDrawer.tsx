'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCart } from '../../store/cart';
import { Drawer } from '../ui/Drawer';
import { FreeShippingBar } from './FreeShippingBar';
import { CartLineItem } from './CartLineItem';
import { CartUpsell } from './CartUpsell';
import { CouponBox } from './CouponBox';
import { QuoteTotals } from './QuoteTotals';
import { useQuote } from './useQuote';
import { fetchPublicProducts } from '../../lib/catalog/publicApi';
import { Product } from '../../data/types';

export function CartDrawer() {
  const {
    items,
    totals,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    appliedCoupon,
    addItem,
  } = useCart();
  const { quote, error, refresh } = useQuote(items, null, appliedCoupon, isDrawerOpen);

  const [upsellProducts, setUpsellProducts] = useState<Product[]>([]);

  useEffect(() => {
    let isMounted = true;
    fetchPublicProducts({ category: 'under499' }).then((prods) => {
      if (isMounted) {
        setUpsellProducts(prods);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleAddUpsell = (product: Product) => {
    const firstShade = product.shades[0];
    addItem({
      id: firstShade ? `${product.id}-${firstShade.id}` : product.id,
      productId: product.id,
      productSlug: product.slug,
      title: product.title,
      categoryName: product.categoryName,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      selectedShade: firstShade,
      image: product.images.primary,
    });
  };

  // Drawer Title
  const drawerTitle = (
    <div className="flex items-center gap-2">
      <ShoppingBag size={18} className="text-[#C5A059]" />
      <span>Shopping Bag ({totals.itemCount})</span>
    </div>
  );

  // Footer Content
  const drawerFooter = items.length > 0 && (
    <div className="space-y-3.5">
      <CouponBox quote={quote} />

      <div className="pt-1 border-t border-neutral-200">
        <QuoteTotals quote={quote} error={error} onRetry={refresh} />
      </div>

      {/* Checkout CTA */}
      <div className="space-y-2 pt-1">
        <Link
          href="/checkout"
          onClick={closeDrawer}
          className="w-full flex items-center justify-center gap-2 bg-[#6A1B6D] hover:bg-[#521354] text-white text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-4 rounded-[2px] transition-all cursor-pointer shadow-sm active:scale-[0.99]"
        >
          <span>Proceed to Checkout</span>
          <ArrowRight size={14} />
        </Link>

        <div className="flex items-center justify-between text-[11px]">
          <Link
            href="/cart"
            onClick={closeDrawer}
            className="text-neutral-600 hover:text-[#6A1B6D] font-semibold underline underline-offset-2"
          >
            View Complete Shopping Bag
          </Link>
          <span className="flex items-center gap-1 text-neutral-500">
            <ShieldCheck size={13} className="text-[#D4AF37]" />
            100% Secure Checkout
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <Drawer
      isOpen={isDrawerOpen}
      onClose={closeDrawer}
      title={drawerTitle}
      footer={drawerFooter}
      width="max-w-md"
    >
      {items.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
          <div className="w-16 h-16 rounded-full bg-[#FAF8F5] border border-[#EAE2D5] flex items-center justify-center mb-4">
            <ShoppingBag size={28} className="text-[#C5A059]" />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111111] font-serif">
            Your Shopping Bag Is Empty
          </h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-xs leading-relaxed">
            Discover our luxury formulas, velvet mattes, and radiant essentials.
          </p>
          <Link
            href="/shop/all"
            onClick={closeDrawer}
            className="mt-6 inline-block bg-[#111111] hover:bg-[#333333] text-white text-xs font-bold uppercase tracking-[0.12em] px-6 py-3 rounded-[2px] transition-colors"
          >
            Explore Cosmetics
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Dynamic Free Shipping Bar */}
          <FreeShippingBar subtotal={quote?.subtotal ?? totals.subtotal} threshold={quote?.freeShippingMin} />

          {/* Cart Items List */}
          <div className="divide-y divide-neutral-100">
            {items.map((item, index) => (
              <CartLineItem
                key={item.id}
                item={item}
                line={quote?.items[index]}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>

          {/* Recommended Add-ons Upsell */}
          {upsellProducts.length > 0 && (
            <CartUpsell
              products={upsellProducts.filter(
                (p) => !items.some((item) => item.productId === p.id)
              )}
              onAddUpsell={handleAddUpsell}
            />
          )}
        </div>
      )}
    </Drawer>
  );
}
