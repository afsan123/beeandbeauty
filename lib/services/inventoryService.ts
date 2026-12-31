import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';
import { revalidateStoreCatalog } from './revalidateStore.ts';

/**
 * Stock lives in product_inventory. Sets the unit count, switches shades on or
 * off, or both; anything left out is unchanged.
 */
export async function setStock(
  productId: string,
  quantity?: number,
  shadesStock?: Record<string, boolean>
): Promise<void> {
  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0)) {
    throw toServiceError({ message: 'bad quantity' }, 'Saving stock: the quantity must be a whole number, 0 or more');
  }

  const row: Record<string, unknown> = { product_id: productId, updated_at: new Date().toISOString() };
  if (quantity !== undefined) row.stock_quantity = quantity;

  if (shadesStock) {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('shades')
      .eq('id', productId)
      .single();
    if (error) throw toServiceError(error, 'Saving shade stock');

    const shades = (Array.isArray(data.shades) ? data.shades : []).map((shade: { id: string; inStock?: boolean }) =>
      shade.id in shadesStock ? { ...shade, inStock: shadesStock[shade.id] } : shade
    );
    const saved = await supabaseAdmin.from('products').update({ shades }).eq('id', productId);
    if (saved.error) throw toServiceError(saved.error, 'Saving shade stock');
    row.shades_stock = Object.fromEntries(
      shades.map((s: { id: string; inStock?: boolean }) => [s.id, s.inStock !== false])
    );
  }

  const { error } = await supabaseAdmin.from('product_inventory').upsert(row, { onConflict: 'product_id' });
  if (error) throw toServiceError(error, 'Saving stock');

  revalidateStoreCatalog({ productId, action: 'updated' });
}
