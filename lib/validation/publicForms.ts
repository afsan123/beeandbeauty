import { ServiceError } from '../services/serviceError.ts';

/** Limits for forms anyone on the internet can post to. */
function field(value: unknown, label: string, max: number, required = false): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) throw new ServiceError(`${label} is required.`, 400);
  if (text.length > max) throw new ServiceError(`${label} can be at most ${max} characters.`, 400);
  return text;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseEmail(value: unknown): string {
  const email = field(value, 'Email address', 200, true).toLowerCase();
  if (!EMAIL.test(email)) throw new ServiceError('Please provide a valid email address.', 400);
  return email;
}

export function parseInquiry(input: Record<string, unknown>) {
  const message = field(input.message, 'Message', 2000, true);
  if (message.length < 10) throw new ServiceError('Please provide at least 10 characters for your message.', 400);
  return {
    fullName: field(input.fullName, 'Full name', 120, true),
    email: parseEmail(input.email),
    phone: field(input.phone, 'Phone number', 30) || undefined,
    subject: field(input.subject, 'Subject', 150) || 'General enquiry',
    message,
  };
}

export function parseReview(input: Record<string, unknown>) {
  const comment = field(input.comment, 'Review', 2000, true);
  if (comment.length < 5) throw new ServiceError('Review must be at least 5 characters.', 400);
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ServiceError('Choose a rating from 1 to 5.', 400);
  }
  return {
    productId: field(input.productId, 'Product', 100, true),
    authorName: field(input.authorName, 'Name', 80, true),
    rating,
    shadeUsed: field(input.shadeUsed, 'Shade', 80) || undefined,
    comment,
  };
}

export function parseBooking(input: Record<string, unknown>) {
  return {
    clientName: field(input.clientName, 'Name', 120, true),
    clientPhone: field(input.clientPhone, 'Phone number', 30, true),
    clientEmail: field(input.clientEmail, 'Email address', 200),
    serviceType: field(input.serviceType, 'Service type', 120, true),
    preferredDate: field(input.preferredDate, 'Date', 40, true),
    preferredTime: field(input.preferredTime, 'Time', 40),
    notes: field(input.notes, 'Notes', 1000),
  };
}
