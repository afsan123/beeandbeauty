import { formatPrice } from './formatters.ts';

export const WHATSAPP_NUMBER = '8801754502430';

export const whatsappUrl = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export function orderWhatsAppUrl(order: {
  orderNumber?: string;
  items: { title: string | null; shadeName?: string | null; quantity: number }[];
  total?: number | null;
}): string {
  const lines = [
    order.orderNumber ? `Hello Bee & Beauty, about my order ${order.orderNumber}:` : 'Hello Bee & Beauty, I would like to order:',
    ...order.items.map((i) => `${i.quantity} × ${i.title ?? 'Item'}${i.shadeName ? ` (${i.shadeName})` : ''}`),
  ];
  if (order.total != null) lines.push(`Total: ${formatPrice(order.total)}`);
  return whatsappUrl(lines.join('\n'));
}
