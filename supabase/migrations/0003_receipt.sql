-- =============================================================
-- In hóa đơn (phiếu bán hàng) trên máy in nhiệt + mã VietQR.
-- Chạy file này trong Supabase Dashboard → SQL Editor (sau 0001, 0002).
-- =============================================================

-- Thông tin cửa hàng in trên phiếu. Chỉ có đúng 1 dòng (id = 1).
create table public.store_settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'Tâm Vũ Smart',
  address text not null default '',
  phone text not null default '',
  footer text not null default 'Cảm ơn quý khách, hẹn gặp lại!',
  paper text not null default '58' check (paper in ('58', '80')),   -- khổ giấy máy in nhiệt (mm)
  auto_print boolean not null default true,                         -- tự mở hộp thoại in sau khi lưu đơn
  bank_bin text not null default '',                                -- mã BIN ngân hàng (VD Vietcombank 970436)
  bank_account text not null default '',
  bank_account_name text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1);

alter table public.store_settings enable row level security;
create policy "store_settings: thành viên xem" on public.store_settings for select using (public.is_member());
create policy "store_settings: chủ sửa" on public.store_settings for update using (public.is_owner()) with check (public.is_owner());

grant select, update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
revoke all on public.store_settings from anon;

-- Dữ liệu một phiếu bán hàng: đơn, dòng hàng, tên người bán, thông tin cửa hàng.
-- security definer để nhân viên in lại được đơn do người khác bán (bảng profiles
-- chỉ cho nhân viên xem chính mình). Không trả giá vốn.
create or replace function public.sale_receipt(p_sale_id bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_member() then raise exception 'Bạn chưa đăng nhập'; end if;

  select jsonb_build_object(
    'id', s.id,
    'sale_date', s.sale_date,
    'created_at', s.created_at,
    'source', s.source,
    'payment_method', s.payment_method,
    'customer', s.customer,
    'note', s.note,
    'total', s.total,
    'status', s.status,
    'seller', coalesce(pr.full_name, ''),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', p.name, 'unit', p.unit, 'warranty', p.warranty,
               'qty', si.qty, 'unit_price', si.unit_price
             ) order by si.id)
      from public.sale_items si join public.products p on p.id = si.product_id
      where si.sale_id = s.id
    ), '[]'::jsonb),
    'store', (select to_jsonb(st) - 'id' - 'updated_at' from public.store_settings st where st.id = 1)
  ) into v
  from public.sales s
  left join public.profiles pr on pr.id = s.created_by
  where s.id = p_sale_id;

  if v is null then raise exception 'Không tìm thấy đơn #%', p_sale_id; end if;
  return v;
end $$;

revoke execute on function public.sale_receipt(bigint) from anon, public;
grant execute on function public.sale_receipt(bigint) to authenticated, service_role;

-- Báo API (PostgREST) nạp lại danh sách bảng/hàm mới ngay.
notify pgrst, 'reload schema';
