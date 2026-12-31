import { NextResponse } from 'next/server.js';
import { revalidateTag } from 'next/cache.js';
import { STORE_TAGS } from '../../../../lib/cache/tags.ts';
import { isAdminGuardResponse, requireAdmin } from '../../../../lib/security/requireAdmin.ts';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';
import { getStoreSettings, updateStoreSettings } from '../../../../lib/services/storeSettings.ts';

// Fees and wallet numbers move money, so only the superadmin may see or change them here.
export async function GET(request: Request) {
  const guard = await requireAdmin(request, { role: 'superadmin' });
  if (isAdminGuardResponse(guard)) return guard.response;

  try {
    return NextResponse.json({ settings: await getStoreSettings() });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Could not load store settings.') },
      { status: errorStatus(error) }
    );
  }
}

export async function PUT(request: Request) {
  const guard = await requireAdmin(request, { role: 'superadmin' });
  if (isAdminGuardResponse(guard)) return guard.response;

  try {
    const settings = await updateStoreSettings(await request.json().catch(() => null));
    revalidateTag(STORE_TAGS.settings, { expire: 0 });
    return NextResponse.json({ settings });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Could not save store settings.') },
      { status: errorStatus(error) }
    );
  }
}
