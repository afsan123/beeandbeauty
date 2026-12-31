import { NextResponse } from 'next/server.js';
import { getCurrentAdminUser } from '../../../../lib/services/adminAuth.ts';
import { getAllSubscribers } from '../../../../lib/services/newsletterService.ts';
import { errorMessage, errorStatus } from '../../../../lib/services/serviceError.ts';

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized executive access.' }, { status: 401 });
  }

  try {
    const subscribers = await getAllSubscribers();
    return NextResponse.json({ subscribers });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: errorMessage(error, 'Error fetching newsletter subscribers.') },
      { status: errorStatus(error) }
    );
  }
}
