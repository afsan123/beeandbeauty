import type { Zone } from './quote.ts';

/** Bangladesh postcodes are four digits, 1000 to 9499. 1000–1236 is Dhaka city. */
export function zoneForPostcode(input: string): Zone | null {
  const code = input.trim();
  if (!/^\d{4}$/.test(code)) return null;
  const number = Number(code);
  if (number < 1000 || number > 9499) return null;
  return number <= 1236 ? 'dhaka' : 'outside';
}
