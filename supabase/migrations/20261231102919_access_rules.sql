-- Deny by default: the public reads the catalog, signed-in customers read their
-- own records, and everything else goes through the server.

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.products, public.categories to anon, authenticated;
grant select on public.customer_profiles, public.orders, public.order_items to authenticated;
grant update (full_name, phone) on public.customer_profiles to authenticated;

drop policy if exists "Public can insert reviews" on public.product_reviews;
drop policy if exists "Public can read approved reviews" on public.product_reviews;
drop policy if exists "Public can read active coupons" on public.coupons;
drop policy if exists "Public can insert contact inquiries" on public.contact_inquiries;
drop policy if exists "Public can subscribe to newsletter" on public.newsletter_subscribers;
drop policy if exists "Public can create studio bookings" on public.studio_bookings;
drop policy if exists "Customers can insert own profile" on public.customer_profiles;

-- Objects created later start private too. EXECUTE for PUBLIC is a global
-- default, so it can only be revoked without IN SCHEMA.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public grant all on sequences to service_role;
alter default privileges for role postgres in schema public grant execute on functions to service_role;
