import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createInquiry } from '../services/inquiryService.ts';
import { subscribeNewsletter } from '../services/newsletterService.ts';
import { parseBooking, parseInquiry, parseReview } from '../validation/publicForms.ts';
import { dhakaDay } from '../formatters.ts';

const inquiry = { fullName: 'Test Person', email: 'a@example.com', subject: 'Shade', message: 'Which shade suits me?' };

describe('a form that cannot be saved is not reported as saved', () => {
  it('rejects the inquiry when the database is unavailable', async () => {
    await assert.rejects(createInquiry(inquiry));
  });

  it('rejects the newsletter sign-up when the database is unavailable', async () => {
    await assert.rejects(subscribeNewsletter('a@example.com'));
  });
});

describe('public form limits', () => {
  it('accepts a normal inquiry and defaults an empty subject', () => {
    assert.equal(parseInquiry({ ...inquiry, subject: undefined }).subject, 'General enquiry');
  });

  it('refuses over-long and non-text values', () => {
    assert.throws(() => parseInquiry({ ...inquiry, message: 'x'.repeat(2001) }), /2000/);
    assert.throws(() => parseInquiry({ ...inquiry, fullName: { a: 1 } }), /name/i);
    assert.throws(() => parseReview({ productId: 'p', authorName: 'A', rating: 5, comment: 'x'.repeat(2001) }), /2000/);
    assert.throws(
      () => parseBooking({ clientName: 'A', clientPhone: '01712345678', serviceType: 'x'.repeat(121), preferredDate: '2027-01-02' }),
      /120/
    );
  });

  it('requires a whole rating from 1 to 5', () => {
    assert.throws(() => parseReview({ productId: 'p', authorName: 'A', comment: 'Lovely cream' }), /rating/i);
    assert.throws(() => parseReview({ productId: 'p', authorName: 'A', rating: 6, comment: 'Lovely cream' }), /rating/i);
  });
});

describe('reporting days follow Bangladesh time', () => {
  it('counts an order placed just after midnight in Dhaka on that day', () => {
    assert.equal(dhakaDay('2026-12-30T18:30:00Z'), '2026-12-31');
  });
});
