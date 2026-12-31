import { isAdminGuardResponse, requireAdmin } from '../../../../../lib/security/requireAdmin.ts';
import { NextResponse } from 'next/server.js';
import { getCurrentAdminUser } from '../../../../../lib/services/adminAuth.ts';
import {
  toggleCouponStatus,
  deleteCoupon,
} from '../../../../../lib/services/couponService.ts';
import { errorMessage, errorStatus } from '../../../../../lib/services/serviceError.ts';

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { isActive } = body;

    const ok = await toggleCouponStatus(id, Boolean(isActive));
    return NextResponse.json({ success: ok, message: 'Coupon status updated.' });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error updating coupon.') },
      { status: errorStatus(error) }
    );
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const guard = await requireAdmin(request, { role: 'superadmin' });
  if (isAdminGuardResponse(guard)) return guard.response;

  const { id } = await params;

  try {
    const ok = await deleteCoupon(id);
    return NextResponse.json({ success: ok, message: 'Coupon removed.' });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error deleting coupon.') },
      { status: errorStatus(error) }
    );
  }
}
