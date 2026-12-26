-- 0008: Chủ xoá hẳn đơn online đã huỷ.
-- Chỉ đơn trạng thái 'cancelled' mới xoá được; đơn khác bị từ chối
-- ngay trong database. Xoá đơn kéo theo các dòng hàng
-- (online_order_items on delete cascade). Đơn bán đã huỷ trong sổ
-- bán hàng (nếu đơn từng được xác nhận) giữ nguyên để đối chiếu.
-- Tiền và tồn kho không đổi: lúc huỷ đã hoàn kho và huỷ đơn bán.

create or replace function public.delete_online_order(p_order_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.online_orders;
begin
  if not public.is_owner() then raise exception 'Chỉ chủ cửa hàng được xoá đơn online'; end if;

  select * into v_order from public.online_orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn online'; end if;
  if v_order.status <> 'cancelled' then
    raise exception 'Chỉ xoá được đơn đã huỷ. Hãy huỷ đơn trước rồi mới xoá.';
  end if;

  delete from public.online_orders where id = p_order_id;
end $$;

revoke execute on function public.delete_online_order(bigint) from public, anon;
grant execute on function public.delete_online_order(bigint) to authenticated, service_role;

notify pgrst, 'reload schema';
