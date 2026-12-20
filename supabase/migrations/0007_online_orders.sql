-- =============================================================
-- Cửa hàng online (story 2 + 3): giỏ hàng, hoàn tất đơn cho khách
-- vãng lai và hộp thư đơn cho Chủ. Chạy trong Supabase Dashboard →
-- SQL Editor (sau 0001–0006). Chạy lại nhiều lần cũng không lỗi.
--
-- Nguyên tắc tiền/kho đã chốt:
-- - Giá và tổng tiền do máy chủ tính từ products.price, không tin
--   số tiền trình duyệt khách gửi lên.
-- - Khách đặt đơn CHƯA trừ tồn kho và CHƯA ghi doanh thu. Chỉ khi Chủ
--   xác nhận, confirm_online_order mới tạo đơn bán source='online'
--   qua create_sale (trừ kho, chụp giá nhập) như bán tại quầy.
-- - Huỷ đơn đã xác nhận hoàn kho qua cancel_sale.
-- - Khách vãng lai (anon) không đọc trực tiếp bảng đơn; chỉ gọi được
--   create_online_order. Thông tin khách chỉ Chủ xem được.
-- =============================================================

-- Đơn bán có thêm nguồn 'online'.
do $$
declare
  v_con text;
begin
  for v_con in
    select conname from pg_constraint
     where conrelid = 'public.sales'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%source%'
  loop
    execute format('alter table public.sales drop constraint %I', v_con);
  end loop;
end $$;
alter table public.sales
  add constraint sales_source_check check (source in ('counter', 'daybook', 'online'));

create table if not exists public.online_orders (
  id bigint generated always as identity primary key,
  code text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  note text not null default '',
  payment_method text not null default 'cod' check (payment_method in ('cod', 'transfer')),
  total bigint not null default 0 check (total >= 0),
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'shipping', 'done', 'cancelled')),
  sale_id bigint references public.sales(id) on delete set null,
  idempotency_key text not null unique,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists online_orders_status_idx
  on public.online_orders (status, created_at desc);
create index if not exists online_orders_phone_idx
  on public.online_orders (phone, created_at desc);

create table if not exists public.online_order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.online_orders(id) on delete cascade,
  product_id bigint not null references public.products(id),
  product_name text not null,
  unit text not null default 'chiếc',
  qty int not null check (qty > 0),
  unit_price bigint not null check (unit_price >= 0)
);
create index if not exists online_order_items_order_idx
  on public.online_order_items (order_id);

alter table public.online_orders enable row level security;
alter table public.online_order_items enable row level security;

drop policy if exists "online_orders: chỉ chủ xem" on public.online_orders;
create policy "online_orders: chỉ chủ xem" on public.online_orders
  for select using (public.is_owner());
drop policy if exists "online_order_items: chỉ chủ xem" on public.online_order_items;
create policy "online_order_items: chỉ chủ xem" on public.online_order_items
  for select using (public.is_owner());

revoke all on public.online_orders from anon, authenticated;
revoke all on public.online_order_items from anon, authenticated;
grant select on public.online_orders to authenticated;
grant select on public.online_order_items to authenticated;
grant all on public.online_orders to service_role;
grant all on public.online_order_items to service_role;

-- Khách vãng lai hoàn tất đơn. p_items = [{"product_id":1,"qty":2}, ...]
create or replace function public.create_online_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_note text default '',
  p_payment_method text default 'cod',
  p_idempotency_key text default '',
  p_website text default ''
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s.]', '', 'g');
  v_name text := trim(coalesce(p_customer_name, ''));
  v_address text := trim(coalesce(p_address, ''));
  v_note text := left(trim(coalesce(p_note, '')), 500);
  v_key text := trim(coalesce(p_idempotency_key, ''));
  v_existing public.online_orders;
  v_order_id bigint;
  v_code text;
  v_total bigint := 0;
  v_lines int := 0;
  v_total_qty int := 0;
  r record;
begin
  -- Trường bẫy bot: khách thật không nhìn thấy nên luôn để trống.
  if coalesce(trim(p_website), '') <> '' then
    raise exception 'Đơn hàng không hợp lệ';
  end if;
  if length(v_key) < 16 or length(v_key) > 100 then
    raise exception 'Đơn hàng không hợp lệ, bạn tải lại trang rồi thử lại nhé';
  end if;

  -- Gửi lại cùng khóa (bấm hai lần/mạng chậm) trả về đơn cũ.
  select * into v_existing from public.online_orders where idempotency_key = v_key;
  if found then
    return jsonb_build_object('id', v_existing.id, 'code', v_existing.code,
                              'total', v_existing.total, 'created_at', v_existing.created_at);
  end if;

  if length(v_name) < 2 or length(v_name) > 100 then
    raise exception 'Bạn nhập họ tên giúp shop nhé';
  end if;
  if v_phone !~ '^0[0-9]{9}$' then
    raise exception 'Số điện thoại chưa đúng, bạn kiểm tra lại giúp shop nhé';
  end if;
  if length(v_address) < 8 or length(v_address) > 300 then
    raise exception 'Bạn nhập địa chỉ nhận hàng đầy đủ giúp shop nhé';
  end if;
  if coalesce(p_payment_method, 'cod') not in ('cod', 'transfer') then
    raise exception 'Hình thức thanh toán không hợp lệ';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'Giỏ hàng trống hoặc có quá nhiều món';
  end if;

  -- Chống spam: một số điện thoại tối đa 5 đơn/giờ.
  if (select count(*) from public.online_orders
       where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Shop đã nhận nhiều đơn từ số này, bạn gọi trực tiếp cho shop giúp nhé';
  end if;

  insert into public.online_orders
    (code, customer_name, phone, address, note, payment_method, idempotency_key)
  values
    ('TMP-' || v_key, v_name, v_phone, v_address, v_note,
     coalesce(p_payment_method, 'cod'), v_key)
  returning id into v_order_id;

  v_code := 'TV' || lpad(v_order_id::text, 6, '0');
  update public.online_orders set code = v_code where id = v_order_id;

  for r in
    select x.product_id, sum(x.qty)::int as qty
      from jsonb_to_recordset(p_items) as x(product_id bigint, qty int)
     group by x.product_id
     order by x.product_id
  loop
    declare
      v_product public.products;
    begin
      if r.product_id is null or r.qty is null or r.qty <= 0 or r.qty > 50 then
        raise exception 'Số lượng sản phẩm không hợp lệ';
      end if;
      select * into v_product from public.products where id = r.product_id for update;
      if not found or not v_product.active or not v_product.online_visible then
        raise exception 'Có sản phẩm không còn bán online, bạn tải lại trang rồi chọn lại nhé';
      end if;
      if v_product.stock < r.qty then
        raise exception 'Sản phẩm "%" chỉ còn % %, bạn giảm số lượng giúp shop nhé',
          v_product.name, v_product.stock, v_product.unit;
      end if;

      insert into public.online_order_items
        (order_id, product_id, product_name, unit, qty, unit_price)
      values
        (v_order_id, v_product.id, v_product.name, v_product.unit, r.qty, v_product.price);

      v_total := v_total + r.qty * v_product.price;
      v_lines := v_lines + 1;
      v_total_qty := v_total_qty + r.qty;
    end;
  end loop;

  if v_lines = 0 or v_total_qty > 100 then
    raise exception 'Giỏ hàng không hợp lệ';
  end if;

  update public.online_orders
     set total = v_total, updated_at = now()
   where id = v_order_id;

  return jsonb_build_object('id', v_order_id, 'code', v_code,
                            'total', v_total, 'created_at', now());
end $$;

-- Chủ xác nhận đơn: trừ kho + tạo đơn bán qua create_sale.
create or replace function public.confirm_online_order(p_order_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.online_orders;
  v_items jsonb;
  v_sale_id bigint;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được xác nhận đơn online'; end if;

  select * into v_order from public.online_orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn online'; end if;
  if v_order.status in ('confirmed', 'shipping', 'done') then
    return v_order.sale_id; -- xác nhận lại không trừ kho hai lần
  end if;
  if v_order.status = 'cancelled' then raise exception 'Đơn đã huỷ, không xác nhận được'; end if;

  select jsonb_agg(jsonb_build_object(
           'product_id', product_id, 'qty', qty, 'unit_price', unit_price)
         order by id)
    into v_items
    from public.online_order_items
   where order_id = p_order_id;

  v_sale_id := public.create_sale(
    v_items,
    case when v_order.payment_method = 'transfer' then 'transfer' else 'cash' end,
    v_order.customer_name || ' · ' || v_order.phone,
    null,
    'online',
    'Đơn online ' || v_order.code ||
      case when v_order.note <> '' then ' · ' || v_order.note else '' end
  );

  update public.online_orders
     set status = 'confirmed', sale_id = v_sale_id, updated_at = now()
   where id = p_order_id;

  return v_sale_id;
end $$;

-- Chủ huỷ đơn: chưa xác nhận chỉ đổi trạng thái; đã xác nhận hoàn kho.
create or replace function public.cancel_online_order(p_order_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.online_orders;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được huỷ đơn online'; end if;

  select * into v_order from public.online_orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn online'; end if;
  if v_order.status = 'cancelled' then return; end if;
  if v_order.status = 'done' then raise exception 'Đơn đã hoàn thành, không huỷ được'; end if;

  if v_order.sale_id is not null then
    perform public.cancel_sale(v_order.sale_id);
  end if;

  update public.online_orders
     set status = 'cancelled', updated_at = now()
   where id = p_order_id;
end $$;

-- Chủ chuyển trạng thái giao hàng: confirmed → shipping → done.
create or replace function public.set_online_order_status(p_order_id bigint, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.online_orders;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được sửa đơn online'; end if;

  select * into v_order from public.online_orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn online'; end if;

  if not ((v_order.status = 'confirmed' and p_status = 'shipping')
       or (v_order.status = 'shipping' and p_status = 'done')) then
    raise exception 'Không chuyển trạng thái đơn như vậy được';
  end if;

  update public.online_orders
     set status = p_status, updated_at = now()
   where id = p_order_id;
end $$;

revoke execute on function public.create_online_order(jsonb, text, text, text, text, text, text, text) from public;
grant execute on function public.create_online_order(jsonb, text, text, text, text, text, text, text)
  to anon, authenticated, service_role;

revoke execute on function public.confirm_online_order(bigint) from public, anon;
grant execute on function public.confirm_online_order(bigint) to authenticated, service_role;
revoke execute on function public.cancel_online_order(bigint) from public, anon;
grant execute on function public.cancel_online_order(bigint) to authenticated, service_role;
revoke execute on function public.set_online_order_status(bigint, text) from public, anon;
grant execute on function public.set_online_order_status(bigint, text) to authenticated, service_role;

notify pgrst, 'reload schema';
