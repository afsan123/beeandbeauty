import { revalidateTag } from 'next/cache.js';
import { STORE_TAGS } from '../../../../lib/cache/tags.ts';
import { isAdminGuardResponse, requireAdmin } from '../../../../lib/security/requireAdmin.ts';
import { NextResponse } from 'next/server.js';
import { getCurrentAdminUser } from '../../../../lib/services/adminAuth.ts';
import {
  getAllReviews,
  updateReview,
  deleteReview,
} from '../../../../lib/services/reviewService.ts';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';

// Ratings on product cards come from approved reviews.
function revalidateReviews() {
  revalidateTag(STORE_TAGS.reviews, { expire: 0 });
  revalidateTag(STORE_TAGS.products, { expire: 0 });
}

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const reviews = await getAllReviews();
    return NextResponse.json({ reviews });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching reviews.') },
      { status: errorStatus(error) }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const { id, isVerified, isApproved } = await request.json();
    if (typeof id !== 'string' || (typeof isVerified !== 'boolean' && typeof isApproved !== 'boolean')) {
      return NextResponse.json({ error: 'A review and a change are required.' }, { status: 400 });
    }
    if (!(await updateReview(id, { isVerified, isApproved }))) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    }
    revalidateReviews();
    return NextResponse.json({ success: true, message: 'Review updated.' });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error updating review.') },
      { status: errorStatus(error) }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdmin(request, { role: 'superadmin' });
  if (isAdminGuardResponse(guard)) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
    }

    if (!(await deleteReview(id))) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    }
    revalidateReviews();
    return NextResponse.json({ success: true, message: 'Review deleted.' });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error deleting review.') },
      { status: errorStatus(error) }
    );
  }
}
