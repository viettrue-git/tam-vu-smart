"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { useProfile } from "@/components/ProfileProvider";
import { Button, Card, Field, Input, Notice, OwnerOnly, PageHeader } from "@/components/ui";
import { createStaff, resetStaffPassword } from "./actions";

export default function NhanVienPage() {
  return (
    <>
      <PageHeader title="Nhân viên" back="/cai-dat" />
      <OwnerOnly>
        <Staff />
      </OwnerOnly>
    </>
  );
}

function Staff() {
  const me = useProfile();
  const [list, setList] = useState<Profile[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("profiles").select("id, full_name, phone, role, active").order("created_at");
    setList((data as Profile[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    setMsg(null);
    setBusy(true);
    const res = await createStaff({ fullName: name, phone, password: pw });
    setBusy(false);
    if (res.error) return setMsg({ kind: "error", text: res.error });
    setMsg({ kind: "success", text: `Đã tạo tài khoản cho ${name || phone}. Đăng nhập bằng SĐT ${phone}.` });
    setName("");
    setPhone("");
    setPw("");
    load();
  };

  const toggle = async (p: Profile) => {
    const { error } = await supabaseBrowser().from("profiles").update({ active: !p.active }).eq("id", p.id);
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    load();
  };

  const reset = async (p: Profile) => {
    const np = prompt(`Mật khẩu mới cho ${p.full_name || p.phone} (tối thiểu 6 ký tự):`);
    if (!np) return;
    const res = await resetStaffPassword(p.id, np);
    setMsg(res.error ? { kind: "error", text: res.error } : { kind: "success", text: "Đã đặt lại mật khẩu" });
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-bold">Thêm nhân viên</h2>
        <Field label="Họ tên">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Số điện thoại (dùng để đăng nhập)">
          <Input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Mật khẩu ban đầu">
          <Input value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Tối thiểu 6 ký tự" />
        </Field>
        <Button onClick={add} disabled={busy}>
          {busy ? "Đang tạo…" : "Tạo tài khoản"}
        </Button>
      </Card>

      <Card className="flex flex-col p-0">
        {list.map((p) => (
          <div key={p.id} className="flex flex-col gap-2 border-b border-chip px-3.5 py-3 last:border-0">
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold">
                  {p.full_name || "Chưa đặt tên"} {!p.active && <span className="text-xs text-danger">(đã khoá)</span>}
                </span>
                <span className="text-xs text-muted">
                  {p.phone} · {p.role === "owner" ? "Chủ cửa hàng" : "Nhân viên"}
                </span>
              </span>
            </div>
            {p.id !== me.id && (
              <div className="flex gap-4 text-sm font-semibold">
                <button type="button" className="min-h-9 text-accent" onClick={() => reset(p)}>
                  Đặt lại mật khẩu
                </button>
                <button type="button" className={p.active ? "min-h-9 text-danger" : "min-h-9 text-accent-dark"} onClick={() => toggle(p)}>
                  {p.active ? "Khoá tài khoản" : "Mở khoá"}
                </button>
              </div>
            )}
          </div>
        ))}
      </Card>
    </main>
  );
}
