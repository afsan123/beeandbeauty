'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import type { Product } from '../../data/types';
import { searchCatalog } from '../../lib/search';
import { formatPrice } from '../../lib/formatters';
import { WHATSAPP_HELLO } from './SocialLinks';

const POPULAR = ['Sunscreen', 'Snail 96', 'CeraVe', 'Retinal', 'ময়েশ্চারাইজার'];

export function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch('/api/products')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => setProducts(data.products))
      .catch(() => setFailed(true));
  }, []);

  const matches = products ? searchCatalog(products, query) : [];
  const hits = matches.slice(0, 4);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    onClose();
  };

  return (
    <div
      className="absolute inset-x-0 top-full max-h-[75vh] overflow-auto border-b-[3px] border-[#6A1B6D] bg-white shadow-2xl"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="mx-auto max-w-[1280px] px-4 pb-6 pt-5 md:px-8">
        <form onSubmit={submit} className="flex items-center gap-2 border-b-2 border-[#6A1B6D]">
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Let's find yours"
            aria-label="Search products"
            className="min-h-12 w-full [&::-webkit-search-cancel-button]:hidden bg-transparent text-lg outline-hidden"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="grid h-11 w-11 place-items-center text-[#6A1B6D]">
            <X size={20} />
          </button>
        </form>

        <div className="my-3 flex flex-wrap gap-2">
          {POPULAR.map((term) => (
            <button key={term} type="button" onClick={() => setQuery(term)} className="min-h-11 rounded-full border border-[#cbb8cb] px-4">
              {term}
            </button>
          ))}
        </div>

        {hits.map((product) => (
          <Link key={product.id} href={`/product/${product.slug}`} onClick={onClose} className="flex items-center gap-3 border-b border-[#F0E6DD] py-2">
            <Image src={product.images.primary} alt="" width={52} height={52} unoptimized className="h-13 w-13 rounded-md bg-[#F0E6DD] object-cover" />
            <span className="min-w-0 flex-1">
              {product.title}
              {product.brandName && <small className="block text-[#6B5A6B]">{product.brandName}</small>}
            </span>
            <b>{formatPrice(product.price)}</b>
          </Link>
        ))}

        {matches.length > hits.length && (
          <button type="button" onClick={submit} className="min-h-11 cursor-pointer font-bold text-[#6A1B6D] underline">
            See all {matches.length} results
          </button>
        )}

        {query.trim() && (failed || (products && hits.length === 0)) && (
          <p className="py-2">
            {failed ? 'Search is not loading right now.' : 'Nothing found.'}{' '}
            <a href={WHATSAPP_HELLO} target="_blank" rel="noopener noreferrer" className="font-bold text-[#6A1B6D] underline">
              Ask us on WhatsApp
            </a>{' '}
            and we will help you find it.
          </p>
        )}
      </div>
    </div>
  );
}
