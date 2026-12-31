import type { DbRow } from '../supabase/row.ts';
import type { StudioTutorial } from '../../data/types.ts';
import { supabaseAdmin } from '../supabase/admin.ts';
import { toServiceError } from './serviceError.ts';
import { revalidateStoreTutorials } from './revalidateStore.ts';

export type { StudioTutorial };

export interface StudioBooking {
  id: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  serviceType: string;
  preferredDate: string;
  preferredTime?: string;
  notes?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

function mapTutorialRow(row: DbRow): StudioTutorial {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    duration: row.duration || '',
    description: row.description || '',
    steps: Array.isArray(row.steps) ? row.steps : [],
    productSlug: row.product_slug,
    productName: row.product_name,
    videoUrl: row.video_url,
    thumbnailUrl: row.thumbnail_url,
    isActive: row.is_active !== false,
    sortOrder: row.sort_order || 0,
  };
}

function mapBookingRow(row: DbRow): StudioBooking {
  return {
    id: row.id,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    clientEmail: row.client_email,
    serviceType: row.service_type,
    preferredDate: row.preferred_date,
    preferredTime: row.preferred_time,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

// Tutorials API
export async function getAllTutorials(): Promise<StudioTutorial[]> {
  const { data, error } = await supabaseAdmin.from('studio_tutorials').select('*').order('sort_order');
  if (error) throw toServiceError(error, 'Loading tutorials');
  return data.map(mapTutorialRow);
}

export async function getActiveTutorials(): Promise<StudioTutorial[]> {
  const all = await getAllTutorials();
  return all.filter((t) => t.isActive);
}

export async function createTutorial(
  input: Omit<StudioTutorial, 'id' | 'sortOrder'> & { sortOrder?: number }
): Promise<StudioTutorial> {
  const { data, error } = await supabaseAdmin
    .from('studio_tutorials')
    .insert({
      title: input.title,
      category: input.category,
      duration: input.duration,
      description: input.description,
      steps: input.steps,
      product_slug: input.productSlug,
      product_name: input.productName,
      video_url: input.videoUrl,
      thumbnail_url: input.thumbnailUrl,
      is_active: input.isActive !== false,
      sort_order: input.sortOrder ?? 0,
    })
    .select()
    .single();
  if (error) throw toServiceError(error, 'Saving the tutorial');
  revalidateStoreTutorials();
  return mapTutorialRow(data);
}

export async function deleteTutorial(id: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('studio_tutorials').delete().eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Deleting the tutorial');
  if (data.length > 0) revalidateStoreTutorials();
  return data.length > 0;
}

// Bookings API
export async function getAllBookings(): Promise<StudioBooking[]> {
  const { data, error } = await supabaseAdmin.from('studio_bookings').select('*').order('created_at', { ascending: false });
  if (error) throw toServiceError(error, 'Loading bookings');
  return data.map(mapBookingRow);
}

export async function createBooking(
  input: Omit<StudioBooking, 'id' | 'status' | 'createdAt'>
): Promise<StudioBooking> {
  const { data, error } = await supabaseAdmin
    .from('studio_bookings')
    .insert({
      client_name: input.clientName,
      client_phone: input.clientPhone,
      client_email: input.clientEmail,
      service_type: input.serviceType,
      preferred_date: input.preferredDate,
      preferred_time: input.preferredTime,
      notes: input.notes,
    })
    .select()
    .single();
  if (error) throw toServiceError(error, 'Saving the booking');
  return mapBookingRow(data);
}

export async function updateBookingStatus(id: string, status: StudioBooking['status']): Promise<StudioBooking | null> {
  const { data, error } = await supabaseAdmin.from('studio_bookings').update({ status }).eq('id', id).select().maybeSingle();
  if (error) throw toServiceError(error, 'Updating the booking');
  return data ? mapBookingRow(data) : null;
}

export async function deleteBooking(id: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('studio_bookings').delete().eq('id', id).select('id');
  if (error) throw toServiceError(error, 'Deleting the booking');
  return data.length > 0;
}
