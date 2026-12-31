import { tryGetSupabaseAdmin } from '../supabase/admin.ts';
import { sha256Buffer } from './crypto.ts';
import { checkRateLimit, type RateLimitResult } from './rateLimit.ts';

/**
 * Rate limit counted in the database, so it holds across server instances.
 * Falls back to this instance's memory when the database cannot be asked.
 */
export async function enforceRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return checkRateLimit(key, limit, windowMs);

  const { data, error } = await admin.rpc('take_rate_limit', {
    p_key: sha256Buffer(key).toString('hex'),
    p_limit: limit,
    p_window_seconds: Math.ceil(windowMs / 1000),
  });
  if (error) {
    console.error('[rate-limit] shared counter failed:', error.code, error.message);
    return checkRateLimit(key, limit, windowMs);
  }
  const retryAfterSeconds = Number(data);
  return { ok: retryAfterSeconds === 0, remaining: 0, retryAfterSeconds };
}
