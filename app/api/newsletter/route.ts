import { enforceRateLimit } from '../../../lib/security/sharedRateLimit.ts';
import { NextRequest, NextResponse } from 'next/server';
import { subscribeNewsletter } from '../../../lib/services/newsletterService';
import { errorStatus } from '../../../lib/services/serviceError.ts';
import { getClientIp, rateLimitResponse } from '../../../lib/security/rateLimit.ts';

export async function POST(req: NextRequest) {
  const limit = await enforceRateLimit(`newsletter:${getClientIp(req)}`, 8, 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  try {
    const body = await req.json().catch(() => null);
    return NextResponse.json(await subscribeNewsletter(body?.email));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Newsletter subscription failed.';
    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: errorStatus(err) }
    );
  }
}
