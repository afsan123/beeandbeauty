# TODO

Open items after the launch audit of beeandbeauty.online. Last updated 1 January 2027.

## Before launch (owner)

- [ ] Add a bKash or Nagad number in the admin panel. Until then, outside-Dhaka customers can only order on WhatsApp.
- [ ] Approve the Delivery, Return, Privacy and Terms wording, including the 3-day return window. The draft banners are already removed.
- [ ] Check prices, stock and details for all 19 products. All are tagged `seed-test` and show a stock of 10.
- [ ] Add real ingredient lists. Most products only say to check the packaging.
- [ ] Replace product photos that have prices and phone numbers baked in.
- [ ] Add a home page banner image.
- [ ] Check whether the two COSRX salicylic acid cleanser listings are the same product.

## Content and code fixes

- [ ] Contact page: make the reply time consistent. The page says 24 business hours, the form's success message says 4-6.
- [ ] Terms: remove "verified manufacturer laboratory testing" unless it is true.
- [ ] Privacy and Delivery policies: remove the SMS update promises unless SMS is actually sent.
- [ ] Terms: bKash and Nagad are listed as accepted. Make this match the numbers that are set up.
- [ ] Update the 2026 copyright year in the footer and admin login page.

## Testing still to do

- [ ] Test on a real iPhone and Android phone. Only emulated screen sizes were used.
- [ ] Place one real test order inside Dhaka and one outside, then remove them.
- [ ] Re-run the outside-Dhaka payment step.
- [ ] Test sign in, password reset, and the contact, newsletter and review forms.
- [ ] Test the admin panel.
- [ ] Test a working coupon code and order emails.
- [ ] Measure page speed.

## Setup

- [ ] Choose a business email provider for the domain (Zoho Mail Free or forwarding).
- [ ] Add SPF, DKIM and DMARC records for the chosen provider. SPF exists; DKIM and DMARC are missing.
- [ ] Add `RESEND_API_KEY` in Vercel so the site can send email.
- [ ] Delete unused Vercel variables: `NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD`, `NEXT_PUBLIC_DHAKA_SHIPPING_FEE`, `NEXT_PUBLIC_OUTSIDE_DHAKA_SHIPPING_FEE`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (check nothing uses it first).
- [ ] Confirm the domain registrant details in Namecheap are correct, including the phone number.

## Cleanup

- [ ] Delete the `copy-product-images` edge function in Supabase. It now only returns "Gone".
- [ ] Drop the `backup.products_20270101` table once the product data is confirmed.

## Later ideas

- [ ] Set a free-delivery threshold, once the owner confirms an amount.
- [ ] Add a fuller About page with proof of authenticity.
- [ ] Add category tiles to the home page.
- [ ] Collect real customer reviews.
