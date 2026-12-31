import type { StoredOrder } from './services/orderService.ts';

/** What the team and the buyer see for each stored status. */
export const ORDER_STATUS_LABELS: Record<StoredOrder['orderStatus'], string> = {
  pending: 'New',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
