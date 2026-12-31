import { NextResponse } from 'next/server.js';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';
import { getCurrentAdminUser } from '../../../../lib/services/adminAuth.ts';
import {
  getAllCategories,
  createCategory,
} from '../../../../lib/services/categoryService.ts';

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const categories = await getAllCategories();
    return NextResponse.json({ categories });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching categories.') },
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
    if (!body.name || !body.slug) {
      return NextResponse.json(
        { error: 'Category name and slug are required.' },
        { status: 400 }
      );
    }

    const created = await createCategory(body);
    return NextResponse.json({
      success: true,
      category: created,
      message: 'Category created successfully.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error creating category.') },
      { status: errorStatus(error) }
    );
  }
}
