-- =============================================================
-- Ảnh sản phẩm: kho lưu trữ "product-images" trên Supabase Storage.
-- Chạy file này trong Supabase Dashboard → SQL Editor (sau 0001–0003).
-- Chạy lại nhiều lần cũng không lỗi.
-- =============================================================

-- Kho công khai để xem ảnh (link ảnh nằm trong products.image_url).
-- Giới hạn 2 MB/ảnh; app tự nén ảnh xuống ~150 KB trước khi tải lên.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Chỉ Chủ được tải lên, thay, xoá ảnh. Ai cũng xem được qua link công khai.
drop policy if exists "product-images: thành viên xem" on storage.objects;
drop policy if exists "product-images: chủ tải lên" on storage.objects;
drop policy if exists "product-images: chủ sửa" on storage.objects;
drop policy if exists "product-images: chủ xoá" on storage.objects;

create policy "product-images: thành viên xem" on storage.objects
  for select to authenticated using (bucket_id = 'product-images');
create policy "product-images: chủ tải lên" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_owner());
create policy "product-images: chủ sửa" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_owner())
  with check (bucket_id = 'product-images' and public.is_owner());
create policy "product-images: chủ xoá" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_owner());
