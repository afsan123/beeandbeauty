import React from 'react';
import Link from 'next/link';
import type { StudioTutorial } from '../../data/types';

export function SkinSchool({ lessons }: { lessons: StudioTutorial[] }) {
  const shown = lessons.filter((l) => l.videoUrl).slice(0, 3);
  if (shown.length === 0) return null;

  return (
    <section className="bg-[#2D072F] py-9 text-white md:py-14">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <h2 className="mb-6 font-serif text-[clamp(28px,3.4vw,40px)] font-bold text-white">Skin School by Bee &amp; Beauty</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {shown.map((lesson) => (
            <article key={lesson.id}>
              <video src={lesson.videoUrl} poster={lesson.thumbnailUrl} controls preload="none" className="mb-3 aspect-video w-full rounded-xl bg-[#521354]" />
              <h3 className="font-serif text-2xl font-bold text-white">{lesson.title}</h3>
              <p>{lesson.description}</p>
              {lesson.productSlug && (
                <Link href={`/product/${lesson.productSlug}`} className="inline-flex min-h-11 items-center font-bold text-[#D4AF37]">
                  Shop this step
                </Link>
              )}
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm text-[#d9c8da]">
          General skincare education, not medical advice. For persistent skin problems, consult a dermatologist.
        </p>
      </div>
    </section>
  );
}
