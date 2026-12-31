-- One transaction creates an order: it locks stock and coupon, prices the cart
-- with quote_cart, and refuses if the total the buyer saw has changed.

drop function if exists public.create_order_atomic(jsonb);
drop function if exists private.create_order_atomic(jsonb);

alter table public.orders
  add column idempotency_key uuid unique,
  add column payload_hash text,
  add column advance_due numeric(10, 2) not null default 0,
  add column advance_method text check (advance_method in ('bkash', 'nagad')),
  add column advance_txn_id text,
  alter column customer_email drop not null,
  alter column district drop not null,
  alter column order_status set default 'pending';

alter table public.product_reviews alter column is_approved set default false;

create sequence public.order_number_seq;
revoke all on sequence public.order_number_seq from public, anon, authenticated;
grant usage on sequence public.order_number_seq to service_role;

create function public.place_order(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_key uuid;
  v_hash text := md5(p::text);
  v_order public.orders%rowtype;
  v_name text := trim(coalesce(p ->> 'customer_name', ''));
  v_phone text := regexp_replace(coalesce(p ->> 'customer_phone', ''), '[^0-9]', '', 'g');
  v_address text := trim(coalesce(p ->> 'street_address', ''));
  v_zone text := p ->> 'zone';
  v_method text := p ->> 'payment_method';
  v_coupon text := nullif(upper(trim(coalesce(p ->> 'coupon_code', ''))), '');
  v_items jsonb := p -> 'items';
  v_quote jsonb;
  v_problem text;
  v_advance numeric;
  v_txn text := nullif(trim(coalesce(p ->> 'advance_txn_id', '')), '');
  v_number text;
  v_token text;
  v_id uuid;
begin
  begin
    v_key := (p ->> 'idempotency_key')::uuid;
  exception when invalid_text_representation then
    v_key := null;
  end;
  if v_key is null then
    raise exception 'The order request is not valid.' using errcode = 'BB001';
  end if;

  -- A second submit of the same order waits here, then finds the first one.
  perform pg_advisory_xact_lock(hashtextextended(v_key::text, 0));
  select * into v_order from public.orders where idempotency_key = v_key;
  if found then
    if v_order.payload_hash is distinct from v_hash then
      raise exception 'This order was already sent with other details.' using errcode = 'BB001';
    end if;
    return jsonb_build_object(
      'id', v_order.id, 'order_number', v_order.order_number, 'access_token', v_order.access_token, 'replayed', true,
      'items', coalesce((select jsonb_agg(jsonb_build_object(
          'product_id', i.product_id, 'title', i.product_title, 'shade_name', i.shade_name, 'shade_code', i.shade_code,
          'unit_price', i.unit_price, 'quantity', i.quantity, 'line_total', i.line_total))
        from public.order_items i where i.order_id = v_order.id), '[]'::jsonb),
      'subtotal', v_order.subtotal, 'discount_amount', v_order.discount_amount, 'zone', v_order.delivery_zone,
      'shipping_fee', v_order.shipping_fee, 'total', v_order.total_amount,
      'pay_now', v_order.advance_due, 'pay_on_delivery', v_order.total_amount - v_order.advance_due);
  end if;

  if v_phone like '880%' then
    v_phone := substr(v_phone, 3);
  end if;
  if v_name = '' or length(v_name) > 120 then
    raise exception 'Enter your name.' using errcode = 'BB001';
  end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then
    raise exception 'Enter a Bangladesh mobile number.' using errcode = 'BB001';
  end if;
  if v_address = '' or length(v_address) > 500 then
    raise exception 'Enter your address.' using errcode = 'BB001';
  end if;
  if v_zone is null or v_zone not in ('dhaka', 'outside') then
    raise exception 'Choose inside or outside Dhaka.' using errcode = 'BB001';
  end if;
  if v_method is null or v_method not in ('cod', 'bkash', 'nagad') then
    raise exception 'Choose a payment method.' using errcode = 'BB001';
  end if;
  if v_items is null or jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Your cart is empty.' using errcode = 'BB001';
  end if;

  -- Always lock in the same order so two orders cannot deadlock.
  perform 1 from public.products
    where id in (select l ->> 'product_id' from jsonb_array_elements(v_items) l)
    order by id for share;
  perform 1 from public.product_inventory
    where product_id in (select l ->> 'product_id' from jsonb_array_elements(v_items) l)
    order by product_id for update;
  if v_coupon is not null then
    perform 1 from public.coupons where upper(code) = v_coupon for update;
  end if;

  v_quote := public.quote_cart(v_items, v_zone, v_coupon);

  select i ->> 'problem' into v_problem
  from jsonb_array_elements(v_quote -> 'items') i where i ->> 'problem' is not null limit 1;
  if v_problem in ('out_of_stock', 'insufficient_stock') then
    raise exception 'Not enough stock for one of the items.' using errcode = 'BB003', detail = v_quote::text;
  elsif v_problem = 'bad_quantity' then
    raise exception 'Check the quantities in your cart.' using errcode = 'BB001';
  elsif v_problem is not null then
    raise exception 'An item in your cart is no longer available.' using errcode = 'BB002', detail = v_quote::text;
  end if;
  if v_coupon is not null and (v_quote -> 'coupon' ->> 'applied')::boolean is not true then
    raise exception 'That coupon cannot be used.' using errcode = 'BB004', detail = v_quote::text;
  end if;
  if (v_quote ->> 'total')::numeric is distinct from (p ->> 'expected_total')::numeric then
    raise exception 'The total has changed.' using errcode = 'BB005', detail = v_quote::text;
  end if;

  v_advance := (v_quote ->> 'pay_now')::numeric;
  if v_advance > 0 and (p ->> 'advance_method' is null or p ->> 'advance_method' not in ('bkash', 'nagad') or v_txn is null) then
    raise exception 'Send the delivery charge and enter the transaction ID.' using errcode = 'BB001';
  end if;

  update public.product_inventory s
  set stock_quantity = s.stock_quantity - w.quantity, updated_at = now()
  from (
    select l ->> 'product_id' as product_id, sum((l ->> 'quantity')::int) as quantity
    from jsonb_array_elements(v_items) l group by 1
  ) w
  where s.product_id = w.product_id;

  if v_coupon is not null then
    update public.coupons set used_count = used_count + 1 where upper(code) = v_coupon;
  end if;

  v_number := 'BB-' || to_char(now() at time zone 'Asia/Dhaka', 'YYYY') || '-'
    || lpad(nextval('public.order_number_seq')::text, 6, '0') || '-'
    || encode(extensions.gen_random_bytes(3), 'hex');
  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  insert into public.orders (
    order_number, access_token, idempotency_key, payload_hash,
    customer_name, customer_email, customer_phone, street_address, district, delivery_zone,
    subtotal, discount_amount, shipping_fee, total_amount, coupon_code,
    payment_method, advance_due, advance_method, advance_txn_id, target_delivery, notes
  ) values (
    v_number, v_token, v_key, v_hash,
    v_name, nullif(lower(trim(coalesce(p ->> 'customer_email', ''))), ''), v_phone, v_address,
    nullif(trim(coalesce(p ->> 'district', '')), ''), v_zone,
    (v_quote ->> 'subtotal')::numeric, (v_quote ->> 'discount_amount')::numeric,
    (v_quote ->> 'shipping_fee')::numeric, (v_quote ->> 'total')::numeric, v_coupon,
    v_method, v_advance,
    case when v_advance > 0 then p ->> 'advance_method' end, case when v_advance > 0 then v_txn end,
    case when v_zone = 'dhaka' then '24 hours' else '48 hours' end,
    nullif(left(trim(coalesce(p ->> 'notes', '')), 1000), '')
  ) returning id into v_id;

  insert into public.order_items (order_id, product_id, product_title, shade_name, shade_code, unit_price, quantity, line_total)
  select v_id, i ->> 'product_id', i ->> 'title', i ->> 'shade_name', i ->> 'shade_code',
    (i ->> 'unit_price')::numeric, (i ->> 'quantity')::int, (i ->> 'line_total')::numeric
  from jsonb_array_elements(v_quote -> 'items') i;

  return v_quote || jsonb_build_object('id', v_id, 'order_number', v_number, 'access_token', v_token, 'replayed', false);
end;
$$;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;

create function public.cancel_order(p_order_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.order_status not in ('pending', 'confirmed', 'processing') then
    return false;
  end if;

  perform 1 from public.product_inventory
    where product_id in (select product_id from public.order_items where order_id = p_order_id)
    order by product_id for update;
  update public.product_inventory s
  set stock_quantity = s.stock_quantity + w.quantity, updated_at = now()
  from (select product_id, sum(quantity) as quantity from public.order_items where order_id = p_order_id group by 1) w
  where s.product_id = w.product_id;

  if v_order.coupon_code is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where upper(code) = v_order.coupon_code;
  end if;

  update public.orders set order_status = 'cancelled', updated_at = now() where id = p_order_id;
  return true;
end;
$$;
revoke all on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid) to service_role;
