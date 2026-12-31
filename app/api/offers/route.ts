import { NextResponse } from 'next/server.js';
import { getActiveOffers } from '../../../lib/services/limitedOfferService.ts';
import { errorMessage, errorStatus } from '../../../lib/services/serviceError.ts';

export async function GET() {
  try {
    const offers = await getActiveOffers();
    const res = NextResponse.json({ offers });
    res.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res;
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching active offers.') },
      { status: errorStatus(error) }
    );
  }
}
