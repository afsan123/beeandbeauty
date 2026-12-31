import type { DbRow } from '../supabase/row.ts';
import type { Product } from '../../data/types.ts';
import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';
import { setStock } from './inventoryService.ts';
import { generateSlug } from '../slug.ts';
import { revalidateStoreCatalog } from './revalidateStore.ts';

export type ProductInput = Partial<Product> & { title: string; price: number };

const SELECT = '*, brands(slug, name), product_inventory(stock_quantity, shades_stock)';
const CATEGORY_MISSING = 'The selected category does not exist.';

function mapProductRow(row: DbRow): Product {
  const inventory = Array.isArray(row.product_inventory) ? row.product_inventory[0] : row.product_inventory;
  const stockQuantity = Number(inventory?.stock_quantity ?? 0);
  const shadesStock: Record<string, boolean> = inventory?.shades_stock ?? {};
  const price = Number(row.price);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    brandSlug: row.brands?.slug,
    brandName: row.brands?.name,
    size: row.size || undefined,
    subtitle: row.subtitle || '',
    shortDescription: row.short_description || '',
    description: row.description || '',
    howToUse: row.how_to_use || '',
    ingredients: row.ingredients || '',
    details: row.details || {},
    price,
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    // Ratings come only from real approved reviews (DB trigger).
    reviewCount: Number(row.review_count || 0),
    rating: Number(row.review_count || 0) > 0 ? Number(row.rating || 0) : 0,
    badges: Array.isArray(row.badges) ? row.badges : [],
    shades: (Array.isArray(row.shades) ? row.shades : []).map((s: Product['shades'][number]) => ({
      ...s,
      inStock: s.inStock !== false && shadesStock[s.id] !== false,
    })),
    images: {
      primary: row.images?.primary || '/images/products/placeholder.jpg',
      hover: row.images?.hover || row.images?.primary || '/images/products/placeholder.jpg',
      gallery: row.images?.gallery || [],
    },
    stockQuantity,
    onSale: row.in_stock !== false,
    inStock: row.in_stock !== false && stockQuantity > 0,
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isNewLaunch: Boolean(row.is_new_launch),
    isKit: Boolean(row.is_kit),
    isUnder499: price <= 499,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

const COLUMNS: Array<[keyof Product, string]> = [
  ['title', 'title'],
  ['slug', 'slug'],
  ['categorySlug', 'category_slug'],
  ['categoryName', 'category_name'],
  ['size', 'size'],
  ['subtitle', 'subtitle'],
  ['shortDescription', 'short_description'],
  ['description', 'description'],
  ['howToUse', 'how_to_use'],
  ['ingredients', 'ingredients'],
  ['details', 'details'],
  ['price', 'price'],
  ['compareAtPrice', 'compare_at_price'],
  ['badges', 'badges'],
  ['shades', 'shades'],
  ['images', 'images'],
  ['inStock', 'in_stock'],
  ['isFeatured', 'is_featured'],
  ['isBestseller', 'is_bestseller'],
  ['isNewLaunch', 'is_new_launch'],
  ['isKit', 'is_kit'],
  ['tags', 'tags'],
];

/** Only the fields the caller sent. Ratings are never accepted: reviews set them. */
function toRow(input: Partial<Product>): Record<string, unknown> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const [field, column] of COLUMNS) {
    if (input[field] !== undefined) row[column] = input[field];
  }
  if (input.price !== undefined) row.is_under499 = input.price <= 499;
  return row;
}

async function brandId(name: string): Promise<string | null> {
  const clean = name.trim();
  if (!clean) return null;
  const { data, error } = await supabaseAdmin
    .from('brands')
    .upsert({ slug: generateSlug(clean), name: clean }, { onConflict: 'slug' })
    .select('id')
    .single();
  if (error) throw toServiceError(error, 'Saving the brand');
  return data.id;
}

export async function getAllCatalogProducts(): Promise<Product[]> {
  const { data, error } = await supabaseAdmin.from('products').select(SELECT).order('created_at');
  if (error) throw toServiceError(error, 'Loading products');
  return data.map(mapProductRow);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabaseAdmin.from('products').select(SELECT).eq('slug', slug).maybeSingle();
  if (error) throw toServiceError(error, 'Loading the product');
  return data ? mapProductRow(data) : null;
}

export async function getProductById(id: string): Promise<Product | null> {
  const { data, error } = await supabaseAdmin.from('products').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw toServiceError(error, 'Loading the product');
  return data ? mapProductRow(data) : null;
}

async function insertProduct(input: ProductInput & { categorySlug: string }): Promise<Product> {
  const id = input.id || `prod-${crypto.randomUUID()}`;
  const slug = generateSlug(input.slug?.trim() || input.title) || id;
  const categoryName =
    input.categoryName || input.categorySlug.charAt(0).toUpperCase() + input.categorySlug.slice(1);

  const row = {
    ...toRow({ ...input, slug, categoryName }),
    id,
    brand_id: input.brandName ? await brandId(input.brandName) : null,
  };
  const { error } = await supabaseAdmin.from('products').insert(row);
  if (error) throw toServiceError(error, 'Saving the product', CATEGORY_MISSING);
  if (input.stockQuantity !== undefined) await setStock(id, Number(input.stockQuantity));

  return (await getProductById(id))!;
}

export async function createCatalogProduct(
  input: ProductInput & { categorySlug: string }
): Promise<Product> {
  const product = await insertProduct(input);
  revalidateStoreCatalog({
    productId: product.id,
    productSlug: product.slug,
    categorySlug: product.categorySlug,
    action: 'created',
  });
  return product;
}

export async function updateCatalogProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
  if (!(await getProductById(id))) return null;

  const row = toRow(updates);
  if (updates.brandName !== undefined) row.brand_id = await brandId(updates.brandName);
  const { error } = await supabaseAdmin.from('products').update(row).eq('id', id);
  if (error) throw toServiceError(error, 'Updating the product', CATEGORY_MISSING);
  if (updates.stockQuantity !== undefined) await setStock(id, Number(updates.stockQuantity));

  const updated = (await getProductById(id))!;
  revalidateStoreCatalog({
    productId: id,
    productSlug: updated.slug,
    categorySlug: updated.categorySlug,
    action: 'updated',
  });
  return updated;
}

export async function deleteCatalogProduct(id: string): Promise<boolean> {
  const target = await getProductById(id);
  if (!target) return false;

  const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
  if (error) {
    throw toServiceError(
      error,
      'Deleting the product',
      'This product appears in existing orders, so it cannot be deleted. Mark it out of stock instead to hide it from sale.'
    );
  }

  revalidateStoreCatalog({
    productId: id,
    productSlug: target.slug,
    categorySlug: target.categorySlug,
    action: 'deleted',
  });
  return true;
}

export async function bulkCreateCatalogProducts(
  items: Array<ProductInput & { categorySlug?: string }>
): Promise<{
  success: boolean;
  count: number;
  products: Product[];
  errors: Array<{ index: number; title: string; error: string }>;
}> {
  const products: Product[] = [];
  const errors: Array<{ index: number; title: string; error: string }> = [];

  for (const [index, item] of (items ?? []).entries()) {
    const title = item.title?.trim();
    if (!title) {
      errors.push({ index, title: 'Untitled', error: 'Product title is required.' });
    } else if (typeof item.price !== 'number' || !(item.price > 0)) {
      errors.push({ index, title, error: 'Product price must be a valid positive number.' });
    } else if (!item.categorySlug) {
      errors.push({ index, title, error: 'Category is required.' });
    } else {
      try {
        products.push(await insertProduct({ ...item, categorySlug: item.categorySlug }));
      } catch (error) {
        errors.push({ index, title, error: error instanceof Error ? error.message : 'Could not save.' });
      }
    }
  }

  if (products.length > 0) revalidateStoreCatalog({ action: 'bulk_updated' });

  return { success: errors.length === 0, count: products.length, products, errors };
}
