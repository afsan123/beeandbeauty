import { getStoreSettings } from '../../../lib/services/storeSettings.ts';

// Where to send the delivery advance. Read fresh: a wrong number loses money.
export async function GET() {
  try {
    const settings = await getStoreSettings();
    return Response.json({
      bkash: settings.bkashNumber,
      nagad: settings.nagadNumber,
      instructions: settings.paymentInstructions,
      dhakaFee: settings.dhakaFee,
      outsideFee: settings.outsideFee,
    });
  } catch {
    return Response.json({ error: 'Payment details are not available right now.' }, { status: 503 });
  }
}
