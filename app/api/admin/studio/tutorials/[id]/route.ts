import { isAdminGuardResponse, requireAdmin } from '../../../../../../lib/security/requireAdmin.ts';
import { NextResponse } from 'next/server.js';
import { deleteTutorial } from '../../../../../../lib/services/studioService.ts';
import { errorMessage, errorStatus } from '../../../../../../lib/services/serviceError.ts';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin(_request, { role: 'superadmin' });
  if (isAdminGuardResponse(guard)) return guard.response;

  const { id } = await context.params;
  try {
    const deleted = await deleteTutorial(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Tutorial not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Tutorial deleted successfully.',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error deleting tutorial.') },
      { status: errorStatus(error) }
    );
  }
}
