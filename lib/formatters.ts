export * from './price.ts';

const DHAKA_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' });

/** The calendar day in Bangladesh, as YYYY-MM-DD. */
export function dhakaDay(at: string | Date): string {
  return DHAKA_DAY.format(new Date(at));
}
