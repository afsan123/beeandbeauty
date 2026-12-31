import React from 'react';
import Link from 'next/link';
import type { ReviewHighlight } from '../../lib/services/homeService';

export function ReviewHighlights({ reviews }: { reviews: ReviewHighlight[] }) {
  if (reviews.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-9 md:px-8 md:py-14">
      <h2 className="mb-6 font-serif text-[clamp(28px,3.4vw,40px)] font-bold text-[#6A1B6D]">What our customers say</h2>
      <div className="grid gap-5 md:grid-cols-3">
        {reviews.map((review) => (
          <figure key={review.id} className="rounded-xl border border-[#F0E6DD] bg-white p-5">
            <p className="text-xl text-[#9A7A10]" aria-label={`${review.rating} out of 5`}>
              {'★'.repeat(review.rating)}
              {'☆'.repeat(5 - review.rating)}
            </p>
            <blockquote>{review.comment}</blockquote>
            <figcaption className="mt-3 text-sm text-[#6B5A6B]">
              {review.authorName}
              {review.area && `, ${review.area}`}
              <br />
              <Link href={`/product/${review.productSlug}`} className="underline">{review.productTitle}</Link>
              {review.sourceUrl && (
                <>
                  <br />
                  <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">See original post</a>
                </>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
