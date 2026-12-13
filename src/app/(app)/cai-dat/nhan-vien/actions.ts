"use server";

import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { phoneToEmail } from "@/lib/format";

async function assertOwner() {
  const sb = await supabaseServer();
  const { data: ok } = await sb.rpc("is_owner");
  if (!ok) throw new Error("Chỉ chủ cửa hàng được làm thao tác này");
}

export async function createStaff(input: { fullName: string; phone: string; password: string }) {
  try {
    await assertOwner();
    const phone = input.phone.replace(/\D/g, "");
    if (phone.length < 9) return { error: "Số điện thoại chưa đúng" };
    if (input.password.length < 6) return { error: "Mật khẩu tối thiểu 6 ký tự" };
    const { error } = await supabaseAdmin().auth.admin.createUser({
      email: phoneToEmail(phone),
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName.trim(), phone },
    });
    if (error) return { error: error.message.includes("already") ? "Số điện thoại này đã có tài khoản" : error.message };
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Có lỗi xảy ra" };
  }
}

export async function resetStaffPassword(userId: string, password: string) {
  try {
    await assertOwner();
    if (password.length < 6) return { error: "Mật khẩu tối thiểu 6 ký tự" };
    const { error } = await supabaseAdmin().auth.admin.updateUserById(userId, { password });
    if (error) return { error: error.message };
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Có lỗi xảy ra" };
  }
}
