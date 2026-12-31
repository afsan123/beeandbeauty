import React from 'react';
import { formatPrice } from '../../lib/formatters';
import type { DeliveryTerms } from '../../lib/deliveryText';

export function StoryAndTrust({ terms }: { terms: DeliveryTerms }) {
  const facts = [
    ['100% authentic', 'Original brand products'],
    [`Inside Dhaka ${formatPrice(terms.dhakaFee)}`, 'Cash on delivery, target 24 hours'],
    [
      `Outside Dhaka ${formatPrice(terms.outsideFee)}`,
      `${terms.outsideAdvanceRequired ? 'Delivery charge paid in advance, ' : ''}target 48 hours`,
    ],
    ['bKash and Nagad', 'For the advance delivery charge'],
  ];

  return (
    <>
      <section className="mx-auto grid max-w-[1280px] items-center gap-6 px-4 py-9 md:grid-cols-2 md:gap-12 md:px-8 md:py-14">
        <p lang="bn" className="text-[clamp(30px,4vw,46px)] font-semibold leading-snug text-[#6A1B6D]">
          আগে বুঝুন,
          <br />
          তারপর কিনুন
        </p>
        <div>
          <h2 className="mb-2 font-serif text-[clamp(28px,3.4vw,40px)] font-bold text-[#6A1B6D]">Understand first, then buy</h2>
          <p>We are an online shop based in Dhaka. Ask us about a product on WhatsApp before you spend on it.</p>
        </div>
      </section>

      <section className="bg-[#FCE4EC]" aria-label="Why shop with us">
        <ul className="mx-auto grid max-w-[1280px] grid-cols-2 gap-5 px-4 py-6 md:grid-cols-4 md:px-8">
          {facts.map(([title, detail]) => (
            <li key={title}>
              <b className="block text-[#6A1B6D]">{title}</b>
              {detail}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
