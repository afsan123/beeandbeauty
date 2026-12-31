import { supabaseAdmin } from '../supabase/admin.ts';
import { randomToken } from '../security/crypto.ts';
import { parseInquiry } from '../validation/publicForms.ts';
import { toServiceError } from './serviceError.ts';

export interface StoredInquiry {
  id: string;
  ticketNumber: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  createdAt: string;
}

interface InquiryRow {
  id: string;
  ticket_number: string;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: StoredInquiry['status'];
  created_at: string;
}

const toInquiry = (row: InquiryRow): StoredInquiry => ({
  id: row.id,
  ticketNumber: row.ticket_number,
  fullName: row.full_name,
  email: row.email,
  phone: row.phone ?? undefined,
  subject: row.subject,
  message: row.message,
  status: row.status,
  createdAt: row.created_at,
});

export async function createInquiry(payload: unknown): Promise<StoredInquiry> {
  const input = parseInquiry((payload ?? {}) as Record<string, unknown>);
  const { data, error } = await supabaseAdmin
    .from('contact_inquiries')
    .insert({
      // Random, so two inquiries do not collide on the same number.
      ticket_number: `TKT-${randomToken(6).toUpperCase()}`,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
      status: 'new',
    })
    .select()
    .single();
  if (error) throw toServiceError(error, 'Sending your message');
  return toInquiry(data);
}

export async function getAllInquiries(statusFilter?: string): Promise<StoredInquiry[]> {
  let query = supabaseAdmin.from('contact_inquiries').select('*').order('created_at', { ascending: false });
  if (statusFilter && statusFilter !== 'all') query = query.eq('status', statusFilter);
  const { data, error } = await query;
  if (error) throw toServiceError(error, 'Loading inquiries');
  return data.map(toInquiry);
}

export async function updateInquiryStatus(
  idOrTicket: string,
  status: StoredInquiry['status']
): Promise<StoredInquiry | null> {
  const clean = idOrTicket.trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);
  const { data, error } = await supabaseAdmin
    .from('contact_inquiries')
    .update({ status })
    .eq(isUuid ? 'id' : 'ticket_number', clean)
    .select()
    .maybeSingle();
  if (error) throw toServiceError(error, 'Updating the inquiry');
  return data ? toInquiry(data) : null;
}
