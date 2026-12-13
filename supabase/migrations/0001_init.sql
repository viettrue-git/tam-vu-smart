-- =============================================================
-- Tâm Vũ Smart – cơ sở dữ liệu ban đầu
-- Chạy toàn bộ file này trong Supabase Dashboard → SQL Editor.
-- =============================================================

-- ---------- Người dùng & vai trò ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'staff' check (role in ('owner', 'staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Người đầu tiên được tạo là Chủ; những người sau là Nhân viên.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    case when exists (select 1 from public.profiles) then 'staff' else 'owner' end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner' and active);
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active);
$$;

-- ---------- Danh mục, nhà cung cấp, sản phẩm ----------
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  sort int not null default 0
);

create table public.suppliers (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null default '',
  address text not null default '',
  debt bigint not null default 0,          -- số tiền cửa hàng còn nợ NCC
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  brand text not null default '',
  category_id bigint references public.categories(id) on delete set null,
  unit text not null default 'chiếc',
  price bigint not null default 0 check (price >= 0),   -- giá bán
  stock int not null default 0,
  min_stock int not null default 0,
  warranty text not null default '',
  specs jsonb not null default '[]'::jsonb,           -- [{"k":"Dung tích","v":"1.8L"}]
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);

-- Giá nhập tách riêng để nhân viên không đọc được.
create table public.product_costs (
  product_id bigint primary key references public.products(id) on delete cascade,
  cost bigint not null default 0 check (cost >= 0)
);

-- ---------- Bán hàng ----------
create table public.sales (
  id bigint generated always as identity primary key,
  sale_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  source text not null default 'counter' check (source in ('counter', 'daybook')),
  payment_method text not null default 'cash' check (payment_method in ('cash', 'transfer')),
  customer text not null default '',
  note text not null default '',
  total bigint not null default 0,
  status text not null default 'done' check (status in ('done', 'cancelled')),
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index sales_date_idx on public.sales(sale_date);

create table public.sale_items (
  id bigint generated always as identity primary key,
  sale_id bigint not null references public.sales(id) on delete cascade,
  product_id bigint not null references public.products(id),
  qty int not null check (qty > 0),
  unit_price bigint not null check (unit_price >= 0),
  unit_cost bigint not null default 0           -- chụp giá nhập lúc bán, chỉ chủ đọc
);
create index sale_items_sale_idx on public.sale_items(sale_id);
create index sale_items_product_idx on public.sale_items(product_id);

-- ---------- Nhập hàng ----------
create table public.purchases (
  id bigint generated always as identity primary key,
  supplier_id bigint references public.suppliers(id) on delete set null,
  purchase_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  total bigint not null default 0,
  paid bigint not null default 0,
  note text not null default '',
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.purchase_items (
  id bigint generated always as identity primary key,
  purchase_id bigint not null references public.purchases(id) on delete cascade,
  product_id bigint not null references public.products(id),
  qty int not null check (qty > 0),
  unit_cost bigint not null check (unit_cost >= 0)
);
create index purchase_items_product_idx on public.purchase_items(product_id);

create table public.supplier_payments (
  id bigint generated always as identity primary key,
  supplier_id bigint not null references public.suppliers(id) on delete cascade,
  amount bigint not null check (amount > 0),
  note text not null default '',
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------- Kiểm kho ----------
create table public.stock_adjustments (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  old_stock int not null,
  new_stock int not null,
  reason text not null default '',
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);

-- =============================================================
-- Phân quyền (Row Level Security)
-- =============================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.supplier_payments enable row level security;
alter table public.stock_adjustments enable row level security;

create policy "profiles: xem của mình hoặc chủ xem hết" on public.profiles
  for select using (id = auth.uid() or public.is_owner());
create policy "profiles: chủ sửa" on public.profiles
  for update using (public.is_owner());

create policy "categories: thành viên xem" on public.categories for select using (public.is_member());
create policy "categories: chủ quản lý" on public.categories for all using (public.is_owner()) with check (public.is_owner());

create policy "products: thành viên xem" on public.products for select using (public.is_member());
create policy "products: chủ quản lý" on public.products for all using (public.is_owner()) with check (public.is_owner());

create policy "costs: chỉ chủ" on public.product_costs for all using (public.is_owner()) with check (public.is_owner());
create policy "suppliers: chỉ chủ" on public.suppliers for all using (public.is_owner()) with check (public.is_owner());
create policy "purchases: chỉ chủ" on public.purchases for all using (public.is_owner()) with check (public.is_owner());
create policy "purchase_items: chỉ chủ" on public.purchase_items for all using (public.is_owner()) with check (public.is_owner());
create policy "supplier_payments: chỉ chủ" on public.supplier_payments for all using (public.is_owner()) with check (public.is_owner());
create policy "adjustments: chỉ chủ" on public.stock_adjustments for all using (public.is_owner()) with check (public.is_owner());

-- Đơn bán: thành viên xem; tạo/huỷ chỉ qua hàm bên dưới.
create policy "sales: thành viên xem" on public.sales for select using (public.is_member());
create policy "sale_items: thành viên xem" on public.sale_items for select using (public.is_member());

-- Nhân viên không được đọc cột giá vốn trong sale_items.
revoke select on public.sale_items from authenticated, anon;
grant select (id, sale_id, product_id, qty, unit_price) on public.sale_items to authenticated;

-- =============================================================
-- Hàm nghiệp vụ (chạy trọn gói, tự cập nhật tồn kho)
-- =============================================================

-- Tạo đơn bán. p_items = [{"product_id":1,"qty":2,"unit_price":245000}, ...]
create or replace function public.create_sale(
  p_items jsonb,
  p_payment text default 'cash',
  p_customer text default '',
  p_sale_date date default null,
  p_source text default 'counter',
  p_note text default ''
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_sale_id bigint;
  v_total bigint := 0;
  v_item jsonb;
  v_pid bigint;
  v_qty int;
  v_price bigint;
  v_stock int;
  v_name text;
begin
  if not public.is_member() then raise exception 'Bạn chưa đăng nhập'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Đơn hàng trống'; end if;
  if p_sale_date is not null and p_sale_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'Không thể nhập sổ cho ngày trong tương lai';
  end if;
  -- Ngày khác hôm nay (nhập sổ bù) chỉ cho phép trong 7 ngày gần nhất.
  if p_sale_date is not null and p_sale_date < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 7 and not public.is_owner() then
    raise exception 'Nhân viên chỉ được nhập sổ trong 7 ngày gần nhất';
  end if;

  insert into public.sales (sale_date, source, payment_method, customer, note)
  values (coalesce(p_sale_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date), p_source, p_payment, coalesce(p_customer, ''), coalesce(p_note, ''))
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_pid := (v_item->>'product_id')::bigint;
    v_qty := (v_item->>'qty')::int;
    v_price := (v_item->>'unit_price')::bigint;
    if v_qty is null or v_qty <= 0 then raise exception 'Số lượng không hợp lệ'; end if;

    select stock, name into v_stock, v_name from public.products where id = v_pid for update;
    if not found then raise exception 'Không tìm thấy sản phẩm %', v_pid; end if;
    if v_stock < v_qty then
      raise exception 'Không đủ hàng: % (còn %, cần %)', v_name, v_stock, v_qty;
    end if;

    insert into public.sale_items (sale_id, product_id, qty, unit_price, unit_cost)
    values (v_sale_id, v_pid, v_qty, v_price,
            coalesce((select cost from public.product_costs where product_id = v_pid), 0));

    update public.products set stock = stock - v_qty, updated_at = now() where id = v_pid;
    v_total := v_total + v_qty * v_price;
  end loop;

  update public.sales set total = v_total where id = v_sale_id;
  return v_sale_id;
end $$;

-- Huỷ đơn: chủ huỷ bất kỳ; nhân viên chỉ huỷ đơn mình tạo trong ngày. Hoàn lại tồn kho.
create or replace function public.cancel_sale(p_sale_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_sale public.sales;
begin
  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then raise exception 'Không tìm thấy đơn'; end if;
  if v_sale.status = 'cancelled' then raise exception 'Đơn đã huỷ trước đó'; end if;
  if not public.is_owner() and not (v_sale.created_by = auth.uid() and (v_sale.created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) then
    raise exception 'Bạn không có quyền huỷ đơn này';
  end if;

  update public.products p set stock = p.stock + si.qty, updated_at = now()
  from public.sale_items si where si.sale_id = p_sale_id and si.product_id = p.id;
  update public.sales set status = 'cancelled' where id = p_sale_id;
end $$;

-- Tạo phiếu nhập (chỉ chủ). p_items = [{"product_id":1,"qty":6,"unit_cost":1080000}, ...]
create or replace function public.create_purchase(
  p_supplier_id bigint,
  p_items jsonb,
  p_paid bigint default 0,
  p_purchase_date date default null,
  p_note text default ''
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_total bigint := 0;
  v_item jsonb;
  v_pid bigint;
  v_qty int;
  v_cost bigint;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được nhập hàng'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Phiếu nhập trống'; end if;

  insert into public.purchases (supplier_id, purchase_date, note)
  values (p_supplier_id, coalesce(p_purchase_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date), coalesce(p_note, ''))
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_pid := (v_item->>'product_id')::bigint;
    v_qty := (v_item->>'qty')::int;
    v_cost := (v_item->>'unit_cost')::bigint;
    if v_qty is null or v_qty <= 0 then raise exception 'Số lượng không hợp lệ'; end if;

    insert into public.purchase_items (purchase_id, product_id, qty, unit_cost) values (v_id, v_pid, v_qty, v_cost);
    update public.products set stock = stock + v_qty, updated_at = now() where id = v_pid;
    insert into public.product_costs (product_id, cost) values (v_pid, v_cost)
      on conflict (product_id) do update set cost = excluded.cost;   -- giá nhập mới nhất
    v_total := v_total + v_qty * v_cost;
  end loop;

  p_paid := least(greatest(coalesce(p_paid, 0), 0), v_total);
  update public.purchases set total = v_total, paid = p_paid where id = v_id;
  if p_supplier_id is not null then
    update public.suppliers set debt = debt + (v_total - p_paid) where id = p_supplier_id;
  end if;
  return v_id;
end $$;

-- Trả nợ nhà cung cấp.
create or replace function public.pay_supplier(p_supplier_id bigint, p_amount bigint, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng'; end if;
  insert into public.supplier_payments (supplier_id, amount, note) values (p_supplier_id, p_amount, coalesce(p_note, ''));
  update public.suppliers set debt = greatest(debt - p_amount, 0) where id = p_supplier_id;
end $$;

-- Kiểm kho: đặt số tồn thực tế.
create or replace function public.adjust_stock(p_product_id bigint, p_new_stock int, p_reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_old int;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được kiểm kho'; end if;
  if p_new_stock < 0 then raise exception 'Số tồn không được âm'; end if;
  select stock into v_old from public.products where id = p_product_id for update;
  if not found then raise exception 'Không tìm thấy sản phẩm'; end if;
  insert into public.stock_adjustments (product_id, old_stock, new_stock, reason)
    values (p_product_id, v_old, p_new_stock, coalesce(p_reason, ''));
  update public.products set stock = p_new_stock, updated_at = now() where id = p_product_id;
end $$;

-- Lịch sử xuất/nhập một sản phẩm (nhân viên chỉ thấy phần bán).
create or replace function public.product_history(p_product_id bigint, p_limit int default 30)
returns table (happened_at timestamptz, kind text, label text, qty int)
language sql stable security definer set search_path = public as $$
  select * from (
    select s.created_at, 'sale', case when s.source = 'daybook' then 'Bán (sổ cuối ngày)' else 'Bán tại quầy' end, -si.qty
      from public.sale_items si join public.sales s on s.id = si.sale_id
      where si.product_id = p_product_id and s.status = 'done' and public.is_member()
    union all
    select pu.created_at, 'purchase', 'Nhập' || coalesce(' · ' || su.name, ''), pi.qty
      from public.purchase_items pi join public.purchases pu on pu.id = pi.purchase_id
      left join public.suppliers su on su.id = pu.supplier_id
      where pi.product_id = p_product_id and public.is_owner()
    union all
    select a.created_at, 'adjust', 'Kiểm kho' || case when a.reason <> '' then ' · ' || a.reason else '' end, a.new_stock - a.old_stock
      from public.stock_adjustments a
      where a.product_id = p_product_id and public.is_owner()
  ) h order by 1 desc limit p_limit;
$$;

-- ---------- Báo cáo (chỉ chủ) ----------
create or replace function public.report_summary(p_from date, p_to date)
returns table (revenue bigint, profit bigint, orders bigint, units bigint)
language sql stable security definer set search_path = public as $$
  select
    coalesce(sum(si.qty * si.unit_price), 0)::bigint,
    coalesce(sum(si.qty * (si.unit_price - si.unit_cost)), 0)::bigint,
    count(distinct s.id)::bigint,
    coalesce(sum(si.qty), 0)::bigint
  from public.sales s join public.sale_items si on si.sale_id = s.id
  where public.is_owner() and s.status = 'done' and s.sale_date between p_from and p_to;
$$;

create or replace function public.report_daily(p_from date, p_to date)
returns table (day date, revenue bigint, profit bigint)
language sql stable security definer set search_path = public as $$
  select d::date,
    coalesce(sum(si.qty * si.unit_price), 0)::bigint,
    coalesce(sum(si.qty * (si.unit_price - si.unit_cost)), 0)::bigint
  from generate_series(p_from, p_to, interval '1 day') d
  left join public.sales s on s.sale_date = d::date and s.status = 'done'
  left join public.sale_items si on si.sale_id = s.id
  where public.is_owner()
  group by d order by d;
$$;

create or replace function public.report_top_products(p_from date, p_to date, p_limit int default 10)
returns table (product_id bigint, name text, qty bigint, revenue bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, sum(si.qty)::bigint, sum(si.qty * si.unit_price)::bigint
  from public.sales s join public.sale_items si on si.sale_id = s.id join public.products p on p.id = si.product_id
  where public.is_owner() and s.status = 'done' and s.sale_date between p_from and p_to
  group by p.id, p.name order by 3 desc limit p_limit;
$$;

-- Sản phẩm còn hàng nhưng không bán được trong N ngày.
create or replace function public.report_slow_products(p_days int default 30)
returns table (product_id bigint, name text, stock int)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.stock from public.products p
  where public.is_owner() and p.active and p.stock > 0 and not exists (
    select 1 from public.sale_items si join public.sales s on s.id = si.sale_id
    where si.product_id = p.id and s.status = 'done'
      and s.sale_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date - p_days)
  order by p.stock desc;
$$;

create or replace function public.inventory_value()
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(p.stock * coalesce(c.cost, 0)), 0)::bigint
  from public.products p left join public.product_costs c on c.product_id = p.id
  where public.is_owner() and p.active;
$$;

-- Chỉ người đã đăng nhập được gọi các hàm.
revoke execute on all functions in schema public from anon, public;
grant execute on function
  public.is_owner(), public.is_member(),
  public.create_sale(jsonb, text, text, date, text, text),
  public.cancel_sale(bigint),
  public.create_purchase(bigint, jsonb, bigint, date, text),
  public.pay_supplier(bigint, bigint, text),
  public.adjust_stock(bigint, int, text),
  public.product_history(bigint, int),
  public.report_summary(date, date),
  public.report_daily(date, date),
  public.report_top_products(date, date, int),
  public.report_slow_products(int),
  public.inventory_value()
to authenticated;

-- ---------- Danh mục mặc định ----------
insert into public.categories (name, sort) values
  ('Nồi cơm', 1), ('Chảo & nồi', 2), ('Quạt', 3), ('Máy xay', 4), ('Ấm đun', 5), ('Hộp đựng', 6), ('Khác', 99);
