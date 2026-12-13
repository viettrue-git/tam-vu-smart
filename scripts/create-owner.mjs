// Tạo tài khoản CHỦ CỬA HÀNG đầu tiên.
// Cách dùng:  npm run create-owner -- 0912345678 matkhau123 "Nguyễn Văn A"
import { createClient } from "@supabase/supabase-js";

const [phoneRaw, password, fullName = "Chủ cửa hàng"] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local");
  process.exit(1);
}
if (!phoneRaw || !password || password.length < 6) {
  console.error('Cách dùng: npm run create-owner -- <số điện thoại> <mật khẩu ≥ 6 ký tự> "<Họ tên>"');
  process.exit(1);
}

const phone = phoneRaw.replace(/\D/g, "");
const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const { data, error } = await admin.auth.admin.createUser({
  email: `${phone}@tamvusmart.app`,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName, phone },
});
if (error) {
  console.error("Lỗi:", error.message);
  process.exit(1);
}

// Đảm bảo người này là chủ (kể cả khi đã có tài khoản khác trước đó).
const { error: pe } = await admin.from("profiles").update({ role: "owner" }).eq("id", data.user.id);
if (pe) {
  console.error("Đã tạo tài khoản nhưng chưa đặt được quyền chủ:", pe.message);
  process.exit(1);
}
console.log(`Đã tạo tài khoản chủ: ${fullName} – đăng nhập bằng SĐT ${phone}`);
