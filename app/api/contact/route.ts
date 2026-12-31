import { enforceRateLimit } from '../../../lib/security/sharedRateLimit.ts';
import { NextRequest, NextResponse } from 'next/server';
import { createInquiry } from '../../../lib/services/inquiryService';
import { errorStatus } from '../../../lib/services/serviceError.ts';
import { getClientIp, rateLimitResponse } from '../../../lib/security/rateLimit.ts';

export async function POST(req: NextRequest) {
  const limit = await enforceRateLimit(`contact:${getClientIp(req)}`, 6, 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  try {
    const body = await req.json().catch(() => null);
    const inquiry = await createInquiry(body);

    return NextResponse.json(
      {
        success: true,
        ticketNumber: inquiry.ticketNumber,
        message: `Your inquiry has been received under ticket #${inquiry.ticketNumber}. Our support team will contact you within 4-6 business hours.`,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit inquiry.';
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: errorStatus(err) }
    );
  }
}
