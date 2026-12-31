import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resetData, seedProduct, serviceClient, sql } from './helpers.ts';

const db = serviceClient();

describe('catalog model', () => {
  before(() => resetData());

  it('gives every new product an inventory row with no stock', async () => {
    const id = await seedProduct({ price: 500, stock: 3 });
    const bare = await db.from('products').insert({
      id: 'test-bare', slug: 'test-bare', title: 'Bare', category_slug: 'skincare', category_name: 'Skincare', price: 100,
    });
    assert.equal(bare.error, null);
    const rows = await db.from('product_inventory').select('product_id, stock_quantity').in('product_id', [id, 'test-bare']);
    assert.equal(rows.data?.find((r) => r.product_id === 'test-bare')?.stock_quantity, 0);
    assert.equal(rows.data?.find((r) => r.product_id === id)?.stock_quantity, 3);
  });

  it('rejects negative stock', async () => {
    const id = await seedProduct({ price: 500, stock: 1 });
    const { error } = await db.from('product_inventory').update({ stock_quantity: -1 }).eq('product_id', id);
    assert.equal(error?.code, '23514');
  });

  it('gives each inquiry its own ticket number', async () => {
    const row = { full_name: 'A', email: 'a@example.com', subject: 'S', message: 'Hello there' };
    const { data, error } = await db.from('contact_inquiries').insert([row, row]).select('ticket_number');
    assert.equal(error, null);
    assert.equal(new Set(data!.map((r) => r.ticket_number)).size, 2);
    assert.match(data![0].ticket_number, /^TKT-\d{4}-\d{6}$/);
  });

  it('accepts banner media fields', async () => {
    const { data, error } = await db.from('banners')
      .insert({ title: 'T', cta_text: 'Go', cta_href: '/shop/all', media_url: '/x.mp4', media_type: 'video' })
      .select('overlay_opacity').single();
    assert.equal(error, null);
    assert.equal(data!.overlay_opacity, 50);
  });

  it('stores brands, product details, review proof and newsletter consent', async () => {
    const brand = await db.from('brands').insert({ slug: 'cosrx', name: 'COSRX' }).select('id').single();
    assert.equal(brand.error, null);
    const id = await seedProduct({ price: 500, stock: 1 });
    const product = await db.from('products').update({
      brand_id: brand.data!.id, size: '100ml', concerns: ['acne'], suits: 'Oily skin', precautions: 'Patch test', launched_at: new Date().toISOString(),
    }).eq('id', id);
    assert.equal(product.error, null);
    const review = await db.from('product_reviews').insert({
      product_id: id, author_name: 'A', rating: 5, comment: 'Lovely texture', reviewer_area: 'Dhaka',
      source_url: 'https://example.com/post', media: [], media_consent: false,
    });
    assert.equal(review.error, null);
    const sub = await db.from('newsletter_subscribers').insert({ email: 's@example.com', consented_at: new Date().toISOString() });
    assert.equal(sub.error, null);
  });

  it('seeds the categories the site links to', () => {
    const slugs = sql<{ slug: string }>('select slug from public.categories').map((r) => r.slug);
    for (const slug of ['lips', 'face', 'eyes', 'skincare', 'nails', 'kits', 'hair-care', 'bath-body']) {
      assert.ok(slugs.includes(slug), slug);
    }
  });
});
