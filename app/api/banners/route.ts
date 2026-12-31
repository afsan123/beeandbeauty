import { NextResponse } from 'next/server.js';
import { getActiveBanners } from '../../../lib/services/bannerService.ts';
import { errorMessage, errorStatus } from '../../../lib/services/serviceError.ts';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as 'hero' | 'promo' | 'announcement' | undefined;

    const banners = await getActiveBanners(type);
    const res = NextResponse.json({ banners });
    res.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res;
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching banners.') },
      { status: errorStatus(error) }
    );
  }
}
