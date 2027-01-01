'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { Product } from '../../data/types';
import { ProductCard } from '../catalog/ProductCard';

/** Labelled "Popular picks": there is no sales data yet to call anything best selling. */
export function BrandPicks({ products }: { products: Product[] }) {
  // The brand with the most products leads, so the first tab is never a lone item.
  const size = (name: string) => products.filter((p) => p.brandName === name).length;
  const brands = [...new Set(products.flatMap((p) => (p.brandName ? [p.brandName] : [])))].sort(
    (a, b) => size(b) - size(a) || a.localeCompare(b)
  );
  const [selected, setSelected] = useState<string>();
  if (brands.length === 0) return null;

  const brand = selected && brands.includes(selected) ? selected : brands[0];
  const picks = products
    .filter((p) => p.brandName === brand)
    .sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller))
    .slice(0, 4);

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-9 md:px-8 md:py-14">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-serif text-[clamp(28px,3.4vw,40px)] font-bold text-[#6A1B6D]">Popular picks, by brand</h2>
        <Link href={`/search?q=${encodeURIComponent(brand)}`} className="inline-flex min-h-11 items-center font-bold text-[#6A1B6D]">
          View all {brand}
        </Link>
      </div>
      <div role="tablist" className="mb-6 flex flex-wrap gap-2">
        {brands.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={name === brand}
            onClick={() => setSelected(name)}
            className={`min-h-11 cursor-pointer rounded-full border px-4 ${name === brand ? 'border-[#6A1B6D] bg-[#6A1B6D] text-white' : 'border-[#cbb8cb]'}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {picks.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
