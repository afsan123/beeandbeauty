import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetData, sql } from './helpers.ts';
import {
  createCatalogProduct,
  updateCatalogProduct,
  getAllCatalogProducts,
  getProductById,
  bulkCreateCatalogProducts,
} from '../../lib/services/productService.ts';
import { setStock } from '../../lib/services/inventoryService.ts';
import { getAllCategories } from '../../lib/services/categoryService.ts';
import { createBanner, updateBanner, getAllBanners, deleteBanner } from '../../lib/services/bannerService.ts';
import { createOffer, updateOffer, getActiveOffers } from '../../lib/services/limitedOfferService.ts';
import {
  createTutorial,
  getActiveTutorials,
  createBooking,
  updateBookingStatus,
  getAllBookings,
} from '../../lib/services/studioService.ts';

beforeEach(() => resetData());

const cream = {
  title: 'Barrier Cream',
  categorySlug: 'skincare',
  categoryName: 'Skincare',
  price: 900,
};

test('an empty store shows nothing instead of sample content', async () => {
  assert.deepEqual(await getAllCatalogProducts(), []);
  assert.deepEqual(await getAllBanners(), []);
  assert.deepEqual(await getActiveOffers(), []);
  assert.deepEqual(await getActiveTutorials(), []);
  assert.equal((await getAllCategories()).length, 8);
});

test('a read that fails is an error, not an empty or sample store', async () => {
  sql('revoke select on public.products from service_role');
  try {
    await assert.rejects(getAllCatalogProducts());
  } finally {
    sql('grant select on public.products to service_role');
  }
});

test('a new product has no invented details and cannot be bought until stocked', async () => {
  const created = await createCatalogProduct(cream);
  const saved = (await getProductById(created.id))!;
  assert.equal(saved.inStock, false);
  assert.equal(saved.stockQuantity, 0);
  assert.deepEqual(saved.details, {});

  await setStock(created.id, 3);
  const stocked = (await getProductById(created.id))!;
  assert.equal(stocked.inStock, true);
  assert.equal(stocked.stockQuantity, 3);
  assert.deepEqual(stocked.badges, saved.badges);
});

test('a product can be created with its stock, and edits keep every field', async () => {
  const created = await createCatalogProduct({ ...cream, stockQuantity: 5 });
  assert.equal((await getProductById(created.id))!.stockQuantity, 5);

  await updateCatalogProduct(created.id, { howToUse: 'At night.', ingredients: 'Water.', isFeatured: true });
  const saved = (await getProductById(created.id))!;
  assert.equal(saved.howToUse, 'At night.');
  assert.equal(saved.ingredients, 'Water.');
  assert.equal(saved.isFeatured, true);
  assert.equal(saved.stockQuantity, 5);
});

test('a shade can be switched off without touching total stock', async () => {
  const shades = [{ id: 's1', name: 'Rose', hexColor: '#aa0000', code: '01', colorFamily: 'red', inStock: true }];
  const created = await createCatalogProduct({ ...cream, shades: shades as never, stockQuantity: 4 });
  await setStock(created.id, undefined, { s1: false });
  const saved = (await getProductById(created.id))!;
  assert.equal(saved.shades[0].inStock, false);
  assert.equal(saved.stockQuantity, 4);
});

test('a bulk upload saves stock', async () => {
  const result = await bulkCreateCatalogProducts([{ ...cream, stockQuantity: 7 }]);
  assert.equal(result.count, 1);
  assert.equal((await getAllCatalogProducts())[0].stockQuantity, 7);
});

test('a product in a missing category is refused', async () => {
  await assert.rejects(createCatalogProduct({ ...cream, categorySlug: 'nope' }));
  assert.deepEqual(await getAllCatalogProducts(), []);
});

test('banners, offers, tutorials and bookings are saved and read back', async () => {
  const banner = await createBanner({ title: 'Hello', ctaText: 'Shop', ctaHref: '/shop/all', bannerType: 'hero' } as never);
  await updateBanner(banner.id, { title: 'Hello again' });
  assert.equal((await getAllBanners())[0].title, 'Hello again');
  assert.equal(await deleteBanner(banner.id), true);
  assert.deepEqual(await getAllBanners(), []);

  const offer = await createOffer({ code: 'TESTDEAL', title: 'Deal', discountType: 'fixed', discountValue: 50 } as never);
  await updateOffer(offer.id, { title: 'Better deal' });
  assert.equal((await getActiveOffers())[0].title, 'Better deal');

  await createTutorial({ title: 'Patch test', category: 'Skin', steps: [] } as never);
  assert.equal((await getActiveTutorials()).length, 1);

  const booking = await createBooking({ clientName: 'A', clientPhone: '01712345678', serviceType: 'x', preferredDate: '2027-01-01' });
  await updateBookingStatus(booking.id, 'confirmed');
  assert.equal((await getAllBookings())[0].status, 'confirmed');
});

test('a save the database rejects reaches the caller', async () => {
  await assert.rejects(createBanner({ title: 'x', ctaText: 'y', ctaHref: '/', bannerType: 'nope' } as never));
  await assert.rejects(createOffer({ code: 'TESTBAD', title: 'x', discountType: 'nope', discountValue: 1 } as never));
});

test('a product with no units stays switched on for when stock arrives', async () => {
  const created = await createCatalogProduct({ title: 'Switch test', price: 100, categorySlug: 'skincare' });
  assert.equal(created.inStock, false);
  assert.equal(created.onSale, true);
});
