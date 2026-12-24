"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { phoneToEmail } from "@/lib/format";
import { IconEye, IconHome } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (phone.replace(/\D/g, "").length < 9) return setError("Số điện thoại chưa đúng");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: phoneToEmail(phone), password });
    setBusy(false);
    if (error) return setError("Sai số điện thoại hoặc mật khẩu");
    // Về trang gốc để app tự chọn trang đầu theo vai trò:
    // Chủ vào Đơn online, Nhân viên vào Tra cứu sản phẩm.
    router.replace("/");
    router.refresh();
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg">
      <div className="flex flex-col gap-4 rounded-b-[32px] bg-sky px-7 pb-14 pt-16 text-sky-ink">
        <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-surface text-accent">
          <IconHome size={38} />
        </div>
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight">Tâm Vũ Smart</h1>
          <p className="text-base text-[#24506B]">Quản lý bán hàng đồ gia dụng</p>
        </div>
      </div>

      <form onSubmit={submit} className="mx-5 -mt-7 flex flex-col gap-4 rounded-[20px] bg-surface p-5 shadow-lg">
        <h2 className="text-xl font-bold">Đăng nhập</h2>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-text-2">Số điện thoại</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="username"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Nhập số điện thoại"
            className="h-[52px] rounded-xl border border-line-strong px-3.5 text-[17px]"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-text-2">Mật khẩu</span>
          <span className="relative">
            <input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="h-[52px] w-full rounded-xl border border-line-strong py-0 pl-3.5 pr-14 text-[17px]"
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-muted"
            >
              <IconEye />
            </button>
          </span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="h-[54px] rounded-[14px] bg-sky text-[17px] font-bold text-sky-ink disabled:opacity-60">
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>

      <p className="mt-auto px-8 pb-8 pt-6 text-center text-sm text-muted">Quên mật khẩu? Liên hệ chủ cửa hàng để đặt lại.</p>
    </main>
  );
}
