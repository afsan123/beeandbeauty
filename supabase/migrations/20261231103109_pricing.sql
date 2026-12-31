-- The database is the only place a cart is priced.

create table public.store_settings (
  id boolean primary key default true check (id),
  dhaka_fee numeric(10, 0) not null check (dhaka_fee >= 0),
  outside_fee numeric(10, 0) not null check (outside_fee >= 0),
  free_shipping_min numeric(10, 0) check (free_shipping_min > 0),
  outside_advance_required boolean not null default true,
  bkash_number text,
  nagad_number text,
  payment_instructions text
);
alter table public.store_settings enable row level security;
revoke all on table public.store_settings from public, anon, authenticated;
grant select, insert, update on table public.store_settings to service_role;
insert into public.store_settings (dhaka_fee, outside_fee) values (70, 120);

alter table public.coupons add column starts_at timestamptz;
-- Seeded before the owner confirmed any campaign.
update public.coupons set is_active = false where code in ('BEE10', 'GLAM20', 'BEE700', 'BEEFREE');

create function public.quote_cart(p_items jsonb, p_zone text default null, p_coupon text default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_settings public.store_settings%rowtype;
  v_line jsonb;
  v_product public.products%rowtype;
  v_stock public.product_inventory%rowtype;
  v_shade jsonb;
  v_shade_id text;
  v_qty numeric;
  v_wanted numeric;
  v_problem text;
  v_items jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_code text := nullif(upper(trim(coalesce(p_coupon, ''))), '');
  v_coupon public.coupons%rowtype;
  v_reason text;
  v_discount numeric := 0;
  v_free boolean := false;
  v_fee numeric;
  v_total numeric;
  v_pay_now numeric;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'The cart is not valid.' using errcode = 'BB001';
  end if;
  if p_zone is not null and p_zone not in ('dhaka', 'outside') then
    raise exception 'Choose inside or outside Dhaka.' using errcode = 'BB001';
  end if;

  select * into strict v_settings from public.store_settings;

  for v_line in select value from jsonb_array_elements(p_items) loop
    v_problem := null;
    v_shade := null;
    v_shade_id := nullif(v_line ->> 'shade_id', '');
    v_qty := case when jsonb_typeof(v_line -> 'quantity') = 'number' then (v_line ->> 'quantity')::numeric end;

    select * into v_product from public.products where id = v_line ->> 'product_id';
    if not found then
      v_problem := 'unknown_product';
    elsif v_qty is null or v_qty <> trunc(v_qty) or v_qty < 1 or v_qty > 99 then
      v_problem := 'bad_quantity';
    else
      select * into v_stock from public.product_inventory where product_id = v_product.id;
      -- Stock is shared by every line of the same product.
      select coalesce(sum((l ->> 'quantity')::numeric), 0) into v_wanted
      from jsonb_array_elements(p_items) as l
      where l ->> 'product_id' = v_product.id and jsonb_typeof(l -> 'quantity') = 'number';

      if v_product.in_stock is false or coalesce(v_stock.stock_quantity, 0) = 0 then
        v_problem := 'out_of_stock';
      elsif v_wanted > v_stock.stock_quantity then
        v_problem := 'insufficient_stock';
      elsif v_shade_id is not null then
        select s into v_shade
        from jsonb_array_elements(coalesce(v_product.shades, '[]'::jsonb)) as s
        where s ->> 'id' = v_shade_id;
        if v_shade is null
           or v_shade -> 'inStock' = 'false'::jsonb
           or v_stock.shades_stock -> v_shade_id = 'false'::jsonb then
          v_problem := 'shade_unavailable';
        end if;
      end if;
    end if;

    if v_problem is null then
      v_subtotal := v_subtotal + round(v_product.price) * v_qty;
    end if;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_line ->> 'product_id',
      'shade_id', v_shade_id,
      'title', v_product.title,
      'shade_name', v_shade ->> 'name',
      'shade_code', v_shade ->> 'code',
      'unit_price', round(v_product.price),
      'quantity', v_qty,
      'line_total', case when v_problem is null then round(v_product.price) * v_qty end,
      'problem', v_problem
    ));
  end loop;

  if v_code is not null then
    select * into v_coupon from public.coupons where upper(code) = v_code;
    v_reason := case
      when not found then 'unknown'
      when v_coupon.is_active is not true then 'disabled'
      when v_coupon.starts_at > now() then 'not_started'
      when v_coupon.expires_at <= now() then 'expired'
      when v_coupon.used_count >= v_coupon.usage_limit then 'used_up'
      when coalesce(v_coupon.min_spend, 0) > v_subtotal or v_subtotal = 0 then 'min_spend'
    end;
    if v_reason is null then
      if v_coupon.discount_type = 'percentage' then
        v_discount := least(round(v_subtotal * v_coupon.discount_value / 100), v_coupon.max_discount, v_subtotal);
      elsif v_coupon.discount_type = 'fixed' then
        v_discount := least(round(v_coupon.discount_value), v_subtotal);
      else
        v_free := true;
      end if;
    end if;
  end if;

  if p_zone is not null then
    v_fee := case when p_zone = 'dhaka' then v_settings.dhaka_fee else v_settings.outside_fee end;
    if v_free or v_subtotal >= v_settings.free_shipping_min then
      v_fee := 0;
    end if;
    v_total := v_subtotal - v_discount + v_fee;
    v_pay_now := case when p_zone = 'outside' and v_settings.outside_advance_required then v_fee else 0 end;
  end if;

  return jsonb_build_object(
    'items', v_items,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'coupon', case when v_code is not null then
      jsonb_build_object('code', v_code, 'applied', v_reason is null, 'reason', v_reason) end,
    'zone', p_zone,
    'shipping_fee', v_fee,
    'total', v_total,
    'pay_now', v_pay_now,
    'pay_on_delivery', v_total - v_pay_now
  );
end;
$$;
revoke all on function public.quote_cart(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.quote_cart(jsonb, text, text) to service_role;
