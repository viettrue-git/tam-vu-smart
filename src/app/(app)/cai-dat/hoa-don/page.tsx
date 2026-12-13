"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import { BANKS } from "@/lib/vietqr";
import type { StoreSettings } from "@/lib/types";
import { Button, Card, Choice, Field, Input, Loading, Notice, OwnerOnly, PageHeader, Select } from "@/components/ui";

export default function CaiDatHoaDonPage() {
  return (
    <>
      <PageHeader title="Hóa đơn & máy in" back="/cai-dat" />
      <OwnerOnly>
        <ReceiptSettings />
      </OwnerOnly>
    </>
  );
}

function ReceiptSettings() {
  const router = useRouter();
  const [s, setS] = useState<StoreSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    supabaseBrowser()
      .from("store_settings")
      .select("name, address, phone, footer, paper, auto_print, bank_bin, bank_account, bank_account_name")
      .eq("id", 1)
      .maybeSingle<StoreSettings>()
      .then(({ data, error }) => {
        if (error && error.message.includes("store_settings"))
          setMsg({
            kind: "error",
            text: "Chưa có bảng cài đặt hóa đơn. Chạy supabase/migrations/0003_receipt.sql trong Supabase → SQL Editor, rồi tải lại trang.",
          });
        else if (error) setMsg({ kind: "error", text: errMsg(error) });
        else if (!data) setMsg({ kind: "error", text: "Chưa có bảng cài đặt. Hãy chạy supabase/migrations/0003_receipt.sql trong Supabase." });
        setS(data);
      });
  }, []);

  if (!s) return msg ? <div className="p-4"><Notice kind={msg.kind}>{msg.text}</Notice></div> : <Loading />;

  const set = (patch: Partial<StoreSettings>) => {
    setS({ ...s, ...patch });
    setSaved(false);
    setMsg(null);
  };

  const save = async () => {
    setMsg(null);
    setSaved(false);
    if (!s.name.trim()) return setMsg({ kind: "error", text: "Nhập tên cửa hàng" });
    if (s.bank_account && !s.bank_bin) return setMsg({ kind: "error", text: "Chọn ngân hàng cho số tài khoản" });
    setBusy(true);
    const { error } = await supabaseBrowser()
      .from("store_settings")
      .update({
        ...s,
        name: s.name.trim(),
        bank_account: s.bank_account.replace(/\s/g, ""),
        bank_account_name: s.bank_account_name.trim().toUpperCase(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setSaved(true);
  };

  const testPrint = async () => {
    const { data } = await supabaseBrowser().from("sales").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
    if (!data) return setMsg({ kind: "info", text: "Chưa có đơn nào để in thử. Hãy bán một đơn trước." });
    router.push(`/in/hoa-don/${data.id}?print=1`);
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-bold">Thông tin trên phiếu</h2>
        <Field label="Tên cửa hàng">
          <Input value={s.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Địa chỉ">
          <Input value={s.address} onChange={(e) => set({ address: e.target.value })} />
        </Field>
        <Field label="Số điện thoại">
          <Input value={s.phone} inputMode="tel" onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label="Lời chào cuối phiếu">
          <Input value={s.footer} onChange={(e) => set({ footer: e.target.value })} />
        </Field>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-bold">Máy in nhiệt</h2>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-text-2">Khổ giấy</span>
          <div className="grid grid-cols-2 gap-2">
            <Choice active={s.paper === "58"} onClick={() => set({ paper: "58" })}>58 mm</Choice>
            <Choice active={s.paper === "80"} onClick={() => set({ paper: "80" })}>80 mm</Choice>
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-accent" checked={s.auto_print} onChange={(e) => set({ auto_print: e.target.checked })} />
          <span className="text-[15px]">Tự mở hộp thoại in sau khi lưu đơn</span>
        </label>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-bold">Chuyển khoản (mã VietQR)</h2>
        <p className="text-xs text-muted">Đơn thanh toán chuyển khoản sẽ in mã QR có sẵn số tiền và nội dung &quot;DH + số đơn&quot;.</p>
        <Field label="Ngân hàng">
          <Select value={s.bank_bin} onChange={(e) => set({ bank_bin: e.target.value })}>
            <option value="">— Không in mã QR —</option>
            {BANKS.map((b) => (
              <option key={b.bin} value={b.bin}>{b.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Số tài khoản">
          <Input value={s.bank_account} inputMode="numeric" onChange={(e) => set({ bank_account: e.target.value })} />
        </Field>
        <Field label="Tên chủ tài khoản">
          <Input value={s.bank_account_name} onChange={(e) => set({ bank_account_name: e.target.value })} placeholder="NGUYEN VAN A" />
        </Field>
      </Card>

      {/* Thông báo đặt ngay trên nút để thấy kết quả mà không phải cuộn lên. */}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {saved && <Notice kind="success">Đã lưu cài đặt hóa đơn. Các phiếu in từ giờ dùng thông tin mới.</Notice>}
      <Button onClick={save} disabled={busy}>
        {busy ? "Đang lưu…" : saved ? "✓ Đã lưu" : "Lưu cài đặt"}
      </Button>
      <Button variant="ghost" onClick={testPrint}>In thử đơn gần nhất</Button>
    </main>
  );
}
