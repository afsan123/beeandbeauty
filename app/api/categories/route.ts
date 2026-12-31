import { NextResponse } from 'next/server.js';
import { getAllCategories } from '../../../lib/services/categoryService.ts';
import { errorMessage, errorStatus } from '../../../lib/services/serviceError.ts';

export async function GET() {
  try {
    const categories = await getAllCategories();

    const res = NextResponse.json({
      success: true,
      categories,
      total: categories.length,
    });

    res.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res;
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: errorMessage(error, 'Error fetching store categories.') },
      { status: errorStatus(error) }
    );
  }
}
