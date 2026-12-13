-- =============================================================
-- Cấp quyền truy cập bảng cho API (dự án Supabase mới không tự cấp).
-- Quyền theo từng dòng vẫn do Row Level Security ở 0001 quyết định.
-- =============================================================

grant usage on schema public to authenticated, service_role;

-- Người đã đăng nhập: được thao tác, RLS sẽ lọc theo vai trò Chủ / Nhân viên.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Khoá quản trị (chỉ dùng trên máy chủ): toàn quyền.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Nhân viên không được đọc cột giá vốn trong sale_items (đặt lại sau khi cấp chung).
revoke select on public.sale_items from authenticated;
grant select (id, sale_id, product_id, qty, unit_price) on public.sale_items to authenticated;

-- Người chưa đăng nhập: không có quyền gì.
revoke all on all tables in schema public from anon;
