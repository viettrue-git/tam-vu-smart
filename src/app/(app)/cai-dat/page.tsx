"use client";

import Link from "next/link";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import { useProfile } from "@/components/ProfileProvider";
import { Button, Card, Field, Input, Notice, PageHeader } from "@/components/ui";
import { IconNext } from "@/components/icons";

export default function CaiDatPage() {
  const profile = useProfile();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const changePw = async () => {
    setMsg(null);
    if (pw.length < 6) return setMsg({ kind: "error", text: "Mật khẩu tối thiểu 6 ký tự" });
    if (pw !== pw2) return setMsg({ kind: "error", text: "Hai mật khẩu không khớp" });
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setPw("");
    setPw2("");
    setMsg({ kind: "success", text: "Đã đổi mật khẩu" });
  };

  return (
    <>
      <PageHeader title="Tài khoản & cài đặt" back="/tra-cuu" />
      <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
        <Card className="flex flex-col gap-1">
          <span className="text-lg font-bold">{profile.full_name || "Chưa đặt tên"}</span>
          <span className="text-sm text-muted">
            {profile.phone} · {profile.isOwner ? "Chủ cửa hàng" : "Nhân viên"}
          </span>
        </Card>

        {profile.isOwner && (
          <Card className="flex flex-col p-0">
            {[
              { href: "/cai-dat/nhan-vien", label: "Nhân viên", sub: "Thêm, khoá, đặt lại mật khẩu" },
              { href: "/cai-dat/nha-cung-cap", label: "Nhà cung cấp", sub: "Danh sách, công nợ, trả nợ" },
              { href: "/cai-dat/danh-muc", label: "Danh mục sản phẩm", sub: "Nồi cơm, quạt, máy xay…" },
              { href: "/chi-phi", label: "Chi phí hằng ngày", sub: "Điện nước, sửa chữa, mặt bằng, lương…" },
              { href: "/cai-dat/hoa-don", label: "Hóa đơn & máy in", sub: "Thông tin cửa hàng, khổ giấy, mã QR chuyển khoản" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-16 items-center gap-3 border-b border-chip px-3.5 last:border-0">
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px] font-semibold">{l.label}</span>
                  <span className="text-xs text-muted">{l.sub}</span>
                </span>
                <IconNext size={20} className="text-muted" />
              </Link>
            ))}
          </Card>
        )}

        <Card className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Đổi mật khẩu</h2>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <Field label="Mật khẩu mới">
            <Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <Field label="Nhập lại mật khẩu mới">
            <Input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </Field>
          <Button variant="outline" onClick={changePw}>
            Đổi mật khẩu
          </Button>
        </Card>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="danger" className="w-full">
            Đăng xuất
          </Button>
        </form>
      </main>
    </>
  );
}
