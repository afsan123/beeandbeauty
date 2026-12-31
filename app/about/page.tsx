import React from 'react';
import Link from 'next/link';

export const metadata = { title: 'About us | Bee & Beauty', alternates: { canonical: '/about' } };

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 md:py-20">
      <h1 className="mb-4 font-serif text-4xl font-bold text-[#6A1B6D]">Understand first, then buy</h1>
      <p lang="bn" className="mb-6 text-2xl font-semibold text-[#6A1B6D]">আগে বুঝুন, তারপর কিনুন</p>
      <p className="mb-4">We are an online shop based in Dhaka, selling original skincare and beauty products.</p>
      <p className="mb-8">
        If you are not sure whether a product suits you, ask us on WhatsApp before you order.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/shop/all" className="inline-flex min-h-11 items-center rounded-md bg-[#6A1B6D] px-6 font-bold text-white">
          All products
        </Link>
        <Link href="/contact" className="inline-flex min-h-11 items-center rounded-md border border-[#6A1B6D] px-6 font-bold text-[#6A1B6D]">
          Contact us
        </Link>
      </div>
    </main>
  );
}
