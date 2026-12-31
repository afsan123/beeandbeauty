import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createInquiry, getAllInquiries } from '../../lib/services/inquiryService.ts';
import { createReview, getReviews, updateReview } from '../../lib/services/reviewService.ts';
import { getStoreSettings, updateStoreSettings } from '../../lib/services/storeSettings.ts';
import { enforceRateLimit } from '../../lib/security/sharedRateLimit.ts';
import { anonClient, resetData, seedProduct, sql } from './helpers.ts';

describe('public forms are stored in the database', () => {
  beforeEach(() => resetData());

  it('saves an inquiry that the team can read', async () => {
    const saved = await createInquiry({ fullName: 'A', email: 'a@example.com', subject: 'Hi', message: 'Which shade suits me?' });
    assert.deepEqual((await getAllInquiries()).map((i) => i.ticketNumber), [saved.ticketNumber]);
  });

  it('hides a review until it is approved and never trusts a typed email', async () => {
    const productId = await seedProduct({ price: 500, stock: 5 });
    const review = await createReview({ productId, authorName: 'A', rating: 4, comment: 'Lovely cream', authorEmail: 'buyer@example.com' });
    assert.equal(review.isVerifiedBuyer, false);
    assert.equal((await getReviews(productId)).totalCount, 0);

    assert.equal(await updateReview(review.id, { isApproved: true }), true);
    assert.equal((await getReviews(productId)).totalCount, 1);
  });
});

describe('store settings', () => {
  it('saves wallet numbers and restores the fees', async () => {
    const before = await getStoreSettings();
    const form = { ...before, bkashNumber: '01712345678' };
    assert.equal((await updateStoreSettings(form)).bkashNumber, '01712345678');
    assert.equal((await updateStoreSettings(before)).bkashNumber, before.bkashNumber);
  });
});

describe('shared rate limit', () => {
  beforeEach(() => { sql('delete from public.rate_limits'); });

  it('counts in the database and blocks past the limit', async () => {
    assert.equal((await enforceRateLimit('test:1', 2, 60_000)).ok, true);
    assert.equal((await enforceRateLimit('test:1', 2, 60_000)).ok, true);
    const third = await enforceRateLimit('test:1', 2, 60_000);
    assert.equal(third.ok, false);
    assert.ok(third.retryAfterSeconds > 0 && third.retryAfterSeconds <= 60);
  });

  it('cannot be called with the public key', async () => {
    const { error } = await anonClient().rpc('take_rate_limit', { p_key: 'x', p_limit: 1, p_window_seconds: 60 });
    assert.ok(error);
  });
});
