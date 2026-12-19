-- =============================================================
-- Cửa hàng online (story 1): trang sản phẩm công khai cho khách
-- vãng lai. Chạy trong Supabase Dashboard → SQL Editor (sau 0001–0005).
-- Chạy lại nhiều lần cũng không lỗi.
--
-- Khách chưa đăng nhập (anon) KHÔNG đọc trực tiếp bảng nào; chỉ gọi
-- được hàm public_catalog() trả đúng dữ liệu an toàn: tên, thương hiệu,
-- danh mục, đơn vị, giá bán, bảo hành, thông số, ảnh, tình trạng hàng.
-- Giá nhập (product_costs), tồn tối thiểu, mã nội bộ và nhà cung cấp
-- không bao giờ nằm trong dữ liệu trả về.
-- =============================================================

-- Chủ bật/tắt hiển thị từng sản phẩm trên cửa hàng online.
-- Mặc định hiện với mọi sản phẩm đang bán.
alter table public.products
  add column if not exists online_visible boolean not null default true;

create index if not exists products_online_idx
  on public.products (category_id, name)
  where active and online_visible;

create or replace function public.public_catalog()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_store jsonb;
  v_categories jsonb;
  v_products jsonb;
begin
  select jsonb_build_object(
           'name', coalesce(nullif(trim(name), ''), 'Tâm Vũ Smart'),
           'phone', coalesce(phone, ''),
           'address', coalesce(address, '')
         )
    into v_store
    from public.store_settings
   where id = 1;

  select coalesce(jsonb_agg(
           jsonb_build_object('id', c.id, 'name', c.name)
           order by c.sort, c.name
         ), '[]'::jsonb)
    into v_categories
    from public.categories c
   where exists (
           select 1 from public.products p
            where p.category_id = c.id and p.active and p.online_visible
         );

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', p.id,
             'name', p.name,
             'brand', p.brand,
             'category_id', p.category_id,
             'category_name', coalesce(c.name, ''),
             'unit', p.unit,
             'price', p.price,
             'warranty', p.warranty,
             'specs', p.specs,
             'image_url', p.image_url,
             'in_stock', p.stock > 0,
             'max_qty', greatest(p.stock, 0)
           )
           order by (p.stock > 0) desc, coalesce(c.sort, 9999), p.name
         ), '[]'::jsonb)
    into v_products
    from public.products p
    left join public.categories c on c.id = p.category_id
   where p.active and p.online_visible;

  return jsonb_build_object(
    'store', coalesce(v_store, jsonb_build_object('name', 'Tâm Vũ Smart', 'phone', '', 'address', '')),
    'categories', v_categories,
    'products', v_products
  );
end $$;

revoke execute on function public.public_catalog() from public;
grant execute on function public.public_catalog() to anon, authenticated, service_role;

-- Báo API (PostgREST) nạp lại danh sách bảng/hàm mới ngay.
notify pgrst, 'reload schema';
