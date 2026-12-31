import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetData, sql, seedProduct, serviceClient } from './helpers.ts';
import { getCurrentCampaign, getReviewHighlights } from '../../lib/services/homeService.ts';
import { createOffer } from '../../lib/services/limitedOfferService.ts';

beforeEach(() => resetData());

const offer = { code: 'TESTSALE', title: 'A treat', discountType: 'fixed', discountValue: 100 } as never;

test('a campaign shows only while its coupon works', async () => {
  await createOffer(offer);
  assert.equal(await getCurrentCampaign(), null);

  sql(`insert into coupons (code, discount_type, discount_value, min_spend, is_active, expires_at)
       values ('TESTSALE', 'fixed', 100, 500, true, now() + interval '2 days')`);
  const campaign = (await getCurrentCampaign())!;
  assert.equal(campaign.code, 'TESTSALE');
  assert.equal(campaign.minSpend, 500);
  assert.ok(campaign.endsAt);

  sql(`update coupons set usage_limit = 2, used_count = 2 where code = 'TESTSALE'`);
  assert.equal(await getCurrentCampaign(), null);
  sql(`update coupons set used_count = 1 where code = 'TESTSALE'`);
  assert.ok(await getCurrentCampaign());

  sql(`update coupons set expires_at = now() - interval '1 minute' where code = 'TESTSALE'`);
  assert.equal(await getCurrentCampaign(), null);
});

test('only approved reviews reach the homepage', async () => {
  const productId = await seedProduct({ price: 100, stock: 1 });
  const row = { product_id: productId, author_name: 'R', rating: 5, comment: 'Lovely cream' };
  const added = await serviceClient().from('product_reviews').insert(row);
  assert.equal(added.error, null);
  assert.deepEqual(await getReviewHighlights(), []);

  sql(`update product_reviews set is_approved = true`);
  const [review] = await getReviewHighlights();
  assert.equal(review.comment, 'Lovely cream');
  assert.ok(review.productTitle.startsWith('Test product'));
});
