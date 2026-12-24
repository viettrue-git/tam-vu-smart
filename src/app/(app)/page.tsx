import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Trang đầu khi vào app: Chủ thấy Đơn online để xử lý đơn khách đặt ngay,
// Nhân viên vẫn vào Tra cứu sản phẩm như cũ (không xem được đơn online).
// Chưa đăng nhập hoặc không lấy được hồ sơ thì về Tra cứu để layout xử lý
// tiếp (chuyển đăng nhập / báo tài khoản khoá) như trước giờ.
export default async function Home() {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/tra-cuu");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, active")
    .eq("id", user.id)
    .single<Pick<Profile, "role" | "active">>();

  if (profile?.active && profile.role === "owner") redirect("/ban-hang/don-online");
  redirect("/tra-cuu");
}
