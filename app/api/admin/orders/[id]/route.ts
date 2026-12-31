import { NextResponse } from 'next/server.js';
import { revalidateTag } from 'next/cache.js';
import { STORE_TAGS } from '../../../../../lib/cache/tags.ts';
import { errorMessage, errorStatus } from '../../../../../lib/services/serviceError.ts';
import { getCurrentAdminUser } from '../../../../../lib/services/adminAuth.ts';
import {
  getOrderById,
  markAdvanceReceived,
  updateOrderStatus,
  updatePaymentStatus,
} from '../../../../../lib/services/orderService.ts';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: Params) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { status, paymentStatus, courierTrackingCode, advanceReceived } = body;

    let updated = await getOrderById(id);
    if (!updated) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    // Payment first: a cancelled order accepts no further changes.
    if (paymentStatus !== undefined && paymentStatus !== updated.paymentStatus) {
      updated = await updatePaymentStatus(id, paymentStatus);
    }
    if (advanceReceived === true) {
      updated = await markAdvanceReceived(id);
    }

    const nextStatus = status ?? updated!.orderStatus;
    const trackingChanged =
      courierTrackingCode !== undefined && courierTrackingCode !== (updated!.courierTrackingCode ?? '');
    if (nextStatus !== updated!.orderStatus || trackingChanged) {
      updated = await updateOrderStatus(id, nextStatus, courierTrackingCode);
      // Cancelling returns stock, which the storefront shows.
      if (nextStatus === 'cancelled') revalidateTag(STORE_TAGS.products, { expire: 0 });
    }

    return NextResponse.json({
      success: true,
      order: updated,
      message: 'Order updated successfully.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error updating order.') },
      { status: errorStatus(error) }
    );
  }
}
