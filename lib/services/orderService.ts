import { supabaseAdmin } from '../supabase/admin.ts';
import { ServiceError } from './serviceError.ts';
import { timingSafeEqualString } from '../security/crypto.ts';
import { normalizeBdPhone, phonesMatch } from '../security/phone.ts';

export interface StoredOrderItem {
  id?: string;
  productId: string;
  productTitle: string;
  shadeName?: string;
  shadeCode?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface StoredOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  streetAddress: string;
  district: string;
  postalCode?: string;
  deliveryZone: 'dhaka' | 'outside';
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: 'cod' | 'bkash' | 'nagad';
  paymentStatus: 'pending' | 'paid' | 'failed';
  orderStatus: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  targetDelivery: string;
  courierTrackingCode?: string;
  notes?: string;
  advanceDue: number;
  advanceMethod?: 'bkash' | 'nagad';
  advanceTxnId?: string;
  advanceReceivedAt?: string;
  createdAt: string;
  items: StoredOrderItem[];
  customerId?: string;
  accessToken?: string;
}

export interface TrackingStep {
  title: string;
  description: string;
  timestamp?: string;
  status: 'completed' | 'current' | 'upcoming';
}

function mapOrderItemRow(it: Record<string, any>): StoredOrderItem {
  return {
    id: it.id,
    productId: it.product_id,
    productTitle: it.product_title,
    shadeName: it.shade_name ?? undefined,
    shadeCode: it.shade_code ?? undefined,
    unitPrice: Number(it.unit_price),
    quantity: Number(it.quantity),
    lineTotal: Number(it.line_total),
  };
}

function mapOrderRow(orderData: Record<string, any>, items: StoredOrderItem[]): StoredOrder {
  return {
    id: orderData.id,
    orderNumber: orderData.order_number,
    customerName: orderData.customer_name,
    customerEmail: orderData.customer_email ?? '',
    customerPhone: orderData.customer_phone,
    streetAddress: orderData.street_address,
    district: orderData.district ?? '',
    postalCode: orderData.postal_code ?? undefined,
    deliveryZone: orderData.delivery_zone,
    subtotal: Number(orderData.subtotal),
    discountAmount: Number(orderData.discount_amount || 0),
    shippingFee: Number(orderData.shipping_fee),
    totalAmount: Number(orderData.total_amount),
    couponCode: orderData.coupon_code ?? undefined,
    paymentMethod: orderData.payment_method,
    paymentStatus: orderData.payment_status,
    orderStatus: orderData.order_status,
    targetDelivery: orderData.target_delivery,
    courierTrackingCode: orderData.courier_tracking_code ?? undefined,
    notes: orderData.notes ?? undefined,
    advanceDue: Number(orderData.advance_due || 0),
    advanceMethod: orderData.advance_method ?? undefined,
    advanceTxnId: orderData.advance_txn_id ?? undefined,
    advanceReceivedAt: orderData.advance_received_at ?? undefined,
    createdAt: orderData.created_at,
    items,
    customerId: orderData.customer_id || undefined,
    accessToken: orderData.access_token || undefined,
  };
}

export { normalizeBdPhone as normalizePhone };

export async function getOrdersForCustomer(customerId: string): Promise<StoredOrder[]> {
  const { data: ordersData, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[orders] getOrdersForCustomer failed:', error.message);
    throw new ServiceError('Could not load your orders right now.', 503, error.code);
  }
  return (ordersData || []).map((row) =>
    mapOrderRow(row, Array.isArray(row.order_items) ? row.order_items.map(mapOrderItemRow) : [])
  );
}

export function orderMatchesAccessToken(order: StoredOrder, token?: string | null): boolean {
  if (!token || !order.accessToken) return false;
  return timingSafeEqualString(order.accessToken, token);
}

export async function getOrderById(id: string): Promise<StoredOrder | null> {
  const cleanId = id.trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);

  let query = supabaseAdmin.from('orders').select('*');
  if (isUuid) {
    query = query.or(`id.eq.${cleanId},order_number.eq.${cleanId}`);
  } else {
    query = query.eq('order_number', cleanId);
  }

  const { data: orderData, error } = await query.maybeSingle();
  if (error) {
    console.error('[orders] getOrderById failed:', error.message);
    throw new ServiceError('Could not load the order right now.', 503, error.code);
  }
  if (!orderData) return null;

  const { data: itemsData, error: itemsError } = await supabaseAdmin
    .from('order_items')
    .select('*')
    .eq('order_id', orderData.id);
  if (itemsError) {
    console.error('[orders] getOrderById items failed:', itemsError.message);
    throw new ServiceError('Could not load the order right now.', 503, itemsError.code);
  }

  return mapOrderRow(orderData, (itemsData || []).map(mapOrderItemRow));
}

// Only what the team has actually recorded.
const PROGRESS: [StoredOrder['orderStatus'], string, string][] = [
  ['pending', 'Order received', 'We have your order. Our team will contact you to confirm it.'],
  ['confirmed', 'Confirmed', 'Our team has confirmed your order.'],
  ['processing', 'Being prepared', 'Your items are being packed.'],
  ['shipped', 'Dispatched', 'Your parcel is with the courier.'],
  ['delivered', 'Delivered', 'Your parcel has been delivered.'],
];

function buildTimeline(order: StoredOrder): TrackingStep[] {
  if (order.orderStatus === 'cancelled') {
    return [{ title: 'Cancelled', description: 'This order was cancelled.', status: 'current' }];
  }
  const reached = PROGRESS.findIndex(([status]) => status === order.orderStatus);
  return PROGRESS.map(([status, title, description], index) => ({
    title,
    description:
      status === 'shipped' && order.courierTrackingCode
        ? `${description} Tracking code: ${order.courierTrackingCode}.`
        : description,
    status:
      index < reached || order.orderStatus === 'delivered' ? 'completed' : index === reached ? 'current' : 'upcoming',
  }));
}

export async function trackOrderByPhone(
  orderNumber: string,
  phone: string
): Promise<{ order: StoredOrder; timeline: TrackingStep[] } | null> {
  const clean = orderNumber.trim();
  // The year part is upper case and the random suffix lower case.
  const order = await getOrderById(clean.replace(/^bb-/i, 'BB-').replace(/-([0-9A-F]{6})$/i, (m) => m.toLowerCase()));
  if (!order || !phonesMatch(order.customerPhone, phone)) return null;
  return { order, timeline: buildTimeline(order) };
}

export interface OrderFilters {
  status?: string;
  paymentStatus?: string;
  search?: string;
  zone?: string;
}

export async function getAllOrders(filters?: OrderFilters): Promise<StoredOrder[]> {
  let orders: StoredOrder[] = [];

  let query = supabaseAdmin
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.status && filters.status !== 'all') {
    query = query.eq('order_status', filters.status);
  }
  if (filters?.paymentStatus && filters.paymentStatus !== 'all') {
    query = query.eq('payment_status', filters.paymentStatus);
  }
  if (filters?.zone && filters.zone !== 'all') {
    query = query.eq('delivery_zone', filters.zone);
  }

  const { data: ordersData, error } = await query;
  if (error) {
    console.error('[orders] getAllOrders failed:', error.message);
    throw new ServiceError('Could not load orders right now.', 503, error.code);
  }

  if (ordersData && ordersData.length > 0) {
    const orderIds = ordersData.map((o) => o.id);
    const { data: allItemsData, error: itemsError } = await supabaseAdmin
      .from('order_items')
      .select('*')
      .in('order_id', orderIds);
    if (itemsError) {
      console.error('[orders] getAllOrders items failed:', itemsError.message);
      throw new ServiceError('Could not load orders right now.', 503, itemsError.code);
    }

    const itemsByOrderId = new Map<string, StoredOrderItem[]>();
    (allItemsData || []).forEach((it) => {
      const list = itemsByOrderId.get(it.order_id) || [];
      list.push(mapOrderItemRow(it));
      itemsByOrderId.set(it.order_id, list);
    });

    orders = ordersData.map((orderData) => mapOrderRow(orderData, itemsByOrderId.get(orderData.id) || []));
  }

  // Search is applied to the loaded rows.
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
    );
  }

  return orders;
}

const ORDER_STATUSES: StoredOrder['orderStatus'][] = [...PROGRESS.map(([status]) => status), 'cancelled'];

async function writeOrder(id: string, changes: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq('id', id)
    .neq('order_status', 'cancelled')
    .select('id');
  if (error) {
    console.error('[orders] update failed:', error.message);
    throw new ServiceError('Could not update the order.', 503, error.code);
  }
  if (!data.length) throw new ServiceError('This order is cancelled and cannot be changed.', 409);
}

export async function updateOrderStatus(
  orderIdOrNumber: string,
  newStatus: StoredOrder['orderStatus'],
  courierTrackingCode?: string
): Promise<StoredOrder | null> {
  const existing = await getOrderById(orderIdOrNumber);
  if (!existing) return null;
  if (!ORDER_STATUSES.includes(newStatus)) throw new ServiceError('Unknown order status.', 400);

  if (newStatus === 'cancelled') {
    if (existing.orderStatus === 'cancelled') return existing;
    // Returns stock and coupon use in the same transaction.
    const { data, error } = await supabaseAdmin.rpc('cancel_order', { p_order_id: existing.id });
    if (error) {
      console.error('[orders] cancel failed:', error.message);
      throw new ServiceError('Could not cancel the order.', 503, error.code);
    }
    if (!data) throw new ServiceError('A dispatched or delivered order cannot be cancelled.', 409);
  } else {
    const changes: Record<string, unknown> = { order_status: newStatus };
    if (courierTrackingCode !== undefined) changes.courier_tracking_code = courierTrackingCode.trim();
    await writeOrder(existing.id, changes);
  }

  return getOrderById(existing.id);
}

export async function updatePaymentStatus(
  orderIdOrNumber: string,
  newPaymentStatus: StoredOrder['paymentStatus']
): Promise<StoredOrder | null> {
  const existing = await getOrderById(orderIdOrNumber);
  if (!existing) return null;
  await writeOrder(existing.id, { payment_status: newPaymentStatus });
  return getOrderById(existing.id);
}

export async function markAdvanceReceived(orderIdOrNumber: string): Promise<StoredOrder | null> {
  const existing = await getOrderById(orderIdOrNumber);
  if (!existing) return null;
  if (!existing.advanceDue) throw new ServiceError('This order has no delivery advance.', 409);
  await writeOrder(existing.id, { advance_received_at: new Date().toISOString() });
  return getOrderById(existing.id);
}

export interface OrderMetrics {
  totalRevenue: number;
  totalOrders: number;
  pendingCount: number;
  processingCount: number;
  shippedCount: number;
  deliveredCount: number;
  cancelledCount: number;
  aov: number;
  paymentBreakdown: {
    cod: number;
    bkash: number;
    nagad: number;
  };
  zoneBreakdown: {
    dhaka: number;
    outside: number;
  };
}

export async function getOrderMetrics(): Promise<OrderMetrics> {
  const allOrders = await getAllOrders();

  let totalRevenue = 0;
  let pendingCount = 0;
  let processingCount = 0;
  let shippedCount = 0;
  let deliveredCount = 0;
  let cancelledCount = 0;

  const paymentBreakdown = { cod: 0, bkash: 0, nagad: 0 };
  const zoneBreakdown = { dhaka: 0, outside: 0 };

  allOrders.forEach((o) => {
    // Only count non-cancelled orders towards revenue
    if (o.orderStatus !== 'cancelled') {
      totalRevenue += o.totalAmount;
    }

    if (o.orderStatus === 'pending' || o.orderStatus === 'confirmed') pendingCount++;
    else if (o.orderStatus === 'processing') processingCount++;
    else if (o.orderStatus === 'shipped') shippedCount++;
    else if (o.orderStatus === 'delivered') deliveredCount++;
    else if (o.orderStatus === 'cancelled') cancelledCount++;

    if (o.paymentMethod === 'cod') paymentBreakdown.cod++;
    else if (o.paymentMethod === 'bkash') paymentBreakdown.bkash++;
    else if (o.paymentMethod === 'nagad') paymentBreakdown.nagad++;

    if (o.deliveryZone === 'dhaka') zoneBreakdown.dhaka++;
    else zoneBreakdown.outside++;
  });

  const validOrdersCount = allOrders.length - cancelledCount;
  const aov = validOrdersCount > 0 ? Math.round(totalRevenue / validOrdersCount) : 0;

  return {
    totalRevenue,
    totalOrders: allOrders.length,
    pendingCount,
    processingCount,
    shippedCount,
    deliveredCount,
    cancelledCount,
    aov,
    paymentBreakdown,
    zoneBreakdown,
  };
}
