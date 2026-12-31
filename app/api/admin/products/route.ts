import { NextResponse } from 'next/server.js';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';
import { getCurrentAdminUser } from '../../../../lib/services/adminAuth.ts';
import {
  getAllCatalogProducts,
  createCatalogProduct,
  getProductById,
  updateCatalogProduct,
} from '../../../../lib/services/productService.ts';
import { setStock } from '../../../../lib/services/inventoryService.ts';

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const products = await getAllCatalogProducts();
    return NextResponse.json({ products });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching catalog products.') },
      { status: errorStatus(error) }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body.title || !body.price || !body.categorySlug) {
      return NextResponse.json(
        { error: 'Product title, price, and category are required.' },
        { status: 400 }
      );
    }

    const created = await createCatalogProduct(body);
    return NextResponse.json({
      success: true,
      product: created,
      message: 'Product created successfully.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error creating product.') },
      { status: errorStatus(error) }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body.productId) {
      return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
    }

    const { productId, stockQuantity, shadesStock, inStock } = body;
    if (stockQuantity !== undefined || shadesStock) {
      await setStock(productId, stockQuantity, shadesStock);
    }
    const updated =
      typeof inStock === 'boolean'
        ? await updateCatalogProduct(productId, { inStock })
        : await getProductById(productId);
    if (!updated) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      product: updated,
      message: 'Product inventory updated.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error updating product inventory.') },
      { status: errorStatus(error) }
    );
  }
}
