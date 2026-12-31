-- Brands and product details, one stock record per product, review proof fields,
-- banner media, newsletter consent and sequence-backed inquiry tickets.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);
alter table public.brands enable row level security;
revoke all on table public.brands from public, anon, authenticated;
grant all on table public.brands to service_role;

alter table public.products
  add column brand_id uuid references public.brands(id) on delete restrict,
  add column size text,
  add column concerns text[] not null default '{}',
  add column suits text,
  add column precautions text,
  add column launched_at timestamptz;
create index products_brand_id_idx on public.products (brand_id);

-- Stock lives here only; price and badges live on products.
update public.product_inventory set stock_quantity = 0 where stock_quantity is null or stock_quantity < 0;
alter table public.product_inventory
  drop column in_stock,
  drop column price,
  drop column compare_at_price,
  drop column is_bestseller,
  drop column is_new_launch,
  drop column is_featured,
  alter column stock_quantity set default 0,
  alter column stock_quantity set not null,
  add constraint product_inventory_stock_not_negative check (stock_quantity >= 0);

insert into public.product_inventory (product_id)
select id from public.products
on conflict (product_id) do nothing;

create function private.create_product_inventory()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.product_inventory (product_id) values (new.id)
  on conflict (product_id) do nothing;
  return new;
end;
$$;
revoke all on function private.create_product_inventory() from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.create_product_inventory() to service_role;

create trigger trg_create_product_inventory
  after insert on public.products
  for each row execute function private.create_product_inventory();

alter table public.product_reviews
  add column reviewer_area text,
  add column source_url text,
  add column media jsonb not null default '[]'::jsonb,
  add column media_consent boolean not null default false;

alter table public.banners
  add column media_url text,
  add column media_type text not null default 'none' check (media_type in ('none', 'image', 'video', 'gif')),
  add column overlay_opacity integer not null default 50 check (overlay_opacity between 0 and 100);

alter table public.newsletter_subscribers add column consented_at timestamptz;

create sequence public.inquiry_ticket_seq;
revoke all on sequence public.inquiry_ticket_seq from public, anon, authenticated;
grant usage on sequence public.inquiry_ticket_seq to service_role;
alter table public.contact_inquiries
  alter column ticket_number set default
    'TKT-' || to_char(now() at time zone 'Asia/Dhaka', 'YYYY') || '-' ||
    lpad(nextval('public.inquiry_ticket_seq')::text, 6, '0');

insert into public.categories (id, slug, name, short_title, sort_order) values
  ('lips', 'lips', 'Lips', 'Lips', 1),
  ('face', 'face', 'Face', 'Face', 2),
  ('eyes', 'eyes', 'Eyes', 'Eyes', 3),
  ('skincare', 'skincare', 'Skincare', 'Skincare', 4),
  ('nails', 'nails', 'Nails', 'Nails', 5),
  ('kits', 'kits', 'Gifts & Kits', 'Kits', 6),
  ('hair-care', 'hair-care', 'Hair Care', 'Hair', 7),
  ('bath-body', 'bath-body', 'Bath & Body', 'Bath', 8)
on conflict (slug) do nothing;
