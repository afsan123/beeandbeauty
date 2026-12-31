import { supabaseAdmin } from '../supabase/admin.ts';
import { parseEmail } from '../validation/publicForms.ts';
import { toServiceError } from './serviceError.ts';

export interface NewsletterSubscribeResult {
  success: boolean;
  message: string;
}

export async function subscribeNewsletter(email: unknown): Promise<NewsletterSubscribeResult> {
  const cleanEmail = parseEmail(email);
  const { error } = await supabaseAdmin
    .from('newsletter_subscribers')
    .upsert({ email: cleanEmail, is_active: true }, { onConflict: 'email' });
  if (error) throw toServiceError(error, 'Saving your subscription');

  return { success: true, message: 'You are subscribed to Bee & Beauty updates.' };
}

export interface StoredSubscriber {
  id?: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export async function getAllSubscribers(): Promise<StoredSubscriber[]> {
  const { data, error } = await supabaseAdmin
    .from('newsletter_subscribers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw toServiceError(error, 'Loading subscribers');
  return data.map((d) => ({
    id: d.id,
    email: d.email,
    isActive: Boolean(d.is_active),
    createdAt: d.created_at,
  }));
}
