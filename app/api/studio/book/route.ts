import { enforceRateLimit } from '../../../../lib/security/sharedRateLimit.ts';
import { NextResponse } from 'next/server.js';
import { createBooking } from '../../../../lib/services/studioService.ts';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';
import { parseBooking } from '../../../../lib/validation/publicForms.ts';

export async function POST(request: Request) {
  const { getClientIp, rateLimitResponse } = await import('../../../../lib/security/rateLimit.ts');
  const limit = await enforceRateLimit(`studio-book:${getClientIp(request)}`, 6, 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  try {
    const body = await request.json().catch(() => null);
    const booking = await createBooking(parseBooking(body ?? {}));

    return NextResponse.json({
      success: true,
      booking,
      message: 'Your Pro Beauty Studio session request has been received. Our concierge will contact you via WhatsApp to confirm your slot.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error creating studio booking.') },
      { status: errorStatus(error) }
    );
  }
}
