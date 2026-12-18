-- =============================================================
-- Chi phí vận hành hằng ngày (ngoài nhập hàng):
-- điện nước, mặt bằng, lương, vận chuyển, sửa chữa/xây dựng...
-- Chạy file này trong Supabase Dashboard → SQL Editor (sau 0001–0004).
-- Chạy lại nhiều lần cũng không lỗi.
-- =============================================================

create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  expense_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  category text not null default 'other' check (category in (
    'utilities',   -- Điện nước
    'premises',    -- Mặt bằng
    'payroll',     -- Lương nhân viên
    'transport',   -- Vận chuyển
    'repair',      -- Sửa chữa / xây dựng
    'supplies',    -- Vật tư / văn phòng
    'tax_fees',    -- Thuế / phí
    'marketing',   -- Marketing
    'other'        -- Khác
  )),
  title text not null check (btrim(title) <> ''),
  amount bigint not null check (amount > 0),
  payment_method text not null default 'cash' check (payment_method in ('cash', 'transfer')),
  payee text not null default '',          -- người / đơn vị nhận tiền
  note text not null default '',
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expenses_not_future check (
    expense_date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date
  )
);

create index if not exists expenses_date_idx on public.expenses(expense_date desc);
create index if not exists expenses_category_date_idx on public.expenses(category, expense_date desc);

-- Tự cập nhật updated_at mỗi khi sửa một khoản chi.
create or replace function public.touch_expense_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists expenses_touch_updated_at on public.expenses;
create trigger expenses_touch_updated_at
  before update on public.expenses
  for each row execute function public.touch_expense_updated_at();

-- Phân quyền: chi phí vận hành chỉ Chủ xem và thao tác,
-- nhân viên không đọc được kể cả khi gọi API trực tiếp.
alter table public.expenses enable row level security;

drop policy if exists "expenses: chỉ chủ" on public.expenses;
create policy "expenses: chỉ chủ" on public.expenses
  for all
  using (public.is_owner())
  with check (public.is_owner());

-- Cấp quyền cho API (RLS ở trên vẫn quyết định theo vai trò).
grant select, insert, update, delete on public.expenses to authenticated;
grant usage, select on sequence public.expenses_id_seq to authenticated;
grant all on public.expenses to service_role;
grant all on sequence public.expenses_id_seq to service_role;
revoke all on public.expenses from anon;
