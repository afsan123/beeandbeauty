import type { Product } from '../data/types';

/** Bangla spellings of what shoppers look for, mapped to the words on product pages. */
const BANGLA: Record<string, string> = {
  'সানস্ক্রিন': 'sunscreen',
  'ময়েশ্চারাইজার': 'moisturiz',
  'ক্লিনজার': 'cleanser',
  'সিরাম': 'serum',
  'টোনার': 'toner',
  'ক্রিম': 'cream',
  'লিপস্টিক': 'lipstick',
};

/** Words shoppers type, mapped to the other words product pages use for the same thing. */
const SYNONYMS: Record<string, string[]> = {
  sunscreen: ['spf', 'sun care', 'sun lotion'],
  sunblock: ['sunscreen', 'spf', 'sun care', 'sun lotion'],
  moisturizer: ['moisturiz'],
  moisturiser: ['moisturiz'],
  facewash: ['cleanser'],
  shampoo: ['scalp'],
};

export function searchCatalog(products: Product[], query: string): Product[] {
  if (!query || !query.trim()) {
    return [];
  }

  const typed = query.toLowerCase().trim().normalize('NFC');
  const cleanQuery = Object.entries(BANGLA).reduce(
    (text, [bangla, english]) => text.replaceAll(bangla.normalize('NFC'), english),
    typed
  );
  const searchTerms = cleanQuery.split(/\s+/).filter(Boolean);

  return products
    .map((product) => {
      let score = 0;
      const titleLower = product.title.toLowerCase();
      const brandLower = (product.brandName ?? '').toLowerCase();
      const catLower = product.categoryName.toLowerCase();
      const subLower = product.subtitle.toLowerCase();
      const descLower = `${product.description} ${product.details?.formulation ?? ''}`.toLowerCase();
      const tagsJoined = product.tags.join(' ').toLowerCase();
      const shadeNamesJoined = product.shades.map((s) => s.name).join(' ').toLowerCase();

      // Exact title match gets highest score
      if (titleLower === cleanQuery) {
        score += 100;
      } else if (titleLower.includes(cleanQuery)) {
        score += 50;
      }

      // Check each word term
      for (const term of searchTerms) {
        if (titleLower.includes(term)) score += 20;
        if (brandLower.includes(term)) score += 18;
        if (catLower.includes(term)) score += 15;
        if (subLower.includes(term)) score += 10;
        if (tagsJoined.includes(term)) score += 8;
        if (shadeNamesJoined.includes(term)) score += 6;
        if (descLower.includes(term)) score += 3;
        const everything = `${titleLower} ${subLower} ${descLower}`;
        if (SYNONYMS[term]?.some((word) => everything.includes(word))) score += 12;
      }

      return { product, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.product);
}
