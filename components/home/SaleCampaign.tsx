'use client';

import React, { useState } from 'react';
import type { Campaign } from '../../lib/services/homeService';
import { formatPrice } from '../../lib/formatters';

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' });

export function SaleCampaign({ campaign }: { campaign: Campaign | null }) {
  const [copied, setCopied] = useState(false);
  if (!campaign) return null;

  const copy = () => {
    navigator.clipboard?.writeText(campaign.code).then(() => setCopied(true), () => {});
  };

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-9 md:px-8 md:py-14">
      <div className="flex flex-wrap items-center gap-8 rounded-2xl border-t-4 border-[#D4AF37] bg-[#521354] px-5 py-6 text-white md:px-10 md:py-9">
        <div className="min-w-[260px] flex-1">
          <h2 className="max-w-[22ch] font-serif text-[clamp(28px,3.4vw,40px)] font-bold leading-tight text-white">{campaign.title}</h2>
          <p>
            {campaign.description}
            {campaign.minSpend > 0 && ` Orders of ${formatPrice(campaign.minSpend)} or more.`}
          </p>
          {campaign.endsAt && <p>Valid until {DATE.format(new Date(campaign.endsAt))}.</p>}
        </div>
        <div className="flex items-center gap-4 rounded-lg border border-dashed border-[#D4AF37] py-2 pl-5 pr-2 text-xl font-bold">
          {campaign.code}
          <button type="button" onClick={copy} className="min-h-11 cursor-pointer rounded-md bg-[#D4AF37] px-5 text-base font-bold text-[#2D072F]">
            {copied ? 'Copied' : 'Copy code'}
          </button>
        </div>
      </div>
    </section>
  );
}
