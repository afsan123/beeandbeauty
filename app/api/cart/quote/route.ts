import { quoteCart, type CartLineInput } from '../../../../lib/services/pricingService.ts';
import { errorStatus } from '../../../../lib/services/serviceError.ts';
import { checkRateLimit, getClientIp, rateLimitResponse } from '../../../../lib/security/rateLimit.ts';

function isLine(value: unknown): value is CartLineInput {
  const line = value as Partial<CartLineInput> | null;
  return (
    typeof line?.productId === 'string' &&
    typeof line.quantity === 'number' &&
    (line.shadeId === undefined || typeof line.shadeId === 'string')
  );
}

// A read, so it is a Route Handler: Server Actions would queue behind each other.
export async function POST(req: Request) {
  const limit = checkRateLimit(`quote:${getClientIp(req)}`, 120, 60 * 1000);
  if (!limit.ok) {
    return Response.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  const body = await req.json().catch(() => null);
  const zone = body?.zone ?? null;
  const coupon = body?.coupon ?? null;
  if (
    !Array.isArray(body?.items) || body.items.length > 50 || !body.items.every(isLine) ||
    (zone !== null && zone !== 'dhaka' && zone !== 'outside') ||
    (coupon !== null && (typeof coupon !== 'string' || coupon.length > 40))
  ) {
    return Response.json({ error: 'The bag is not valid.' }, { status: 400 });
  }

  try {
    return Response.json({ quote: await quoteCart(body.items, zone, coupon) });
  } catch (err) {
    console.error('[pricing] quote route failed:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not price your bag right now.' }, { status: errorStatus(err, 503) });
  }
}
