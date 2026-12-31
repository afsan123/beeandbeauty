import { NextResponse } from 'next/server.js';
import { getCurrentAdminUser } from '../../../../lib/services/adminAuth.ts';
import {
  getAllBanners,
  createBanner,
} from '../../../../lib/services/bannerService.ts';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const banners = await getAllBanners();
    return NextResponse.json({ banners });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching banners.') },
      { status: errorStatus(error) }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body.title || !body.ctaText || !body.ctaHref) {
      return NextResponse.json(
        { error: 'Banner title, CTA text, and CTA link are required.' },
        { status: 400 }
      );
    }

    const created = await createBanner(body);
    return NextResponse.json({
      success: true,
      banner: created,
      message: 'Banner created successfully.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error creating banner.') },
      { status: errorStatus(error) }
    );
  }
}
