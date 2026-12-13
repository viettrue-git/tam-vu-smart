"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useCatalog } from "@/lib/useCatalog";
import { addDays, errMsg, fmtDateLong, fmtDateShort, fmtMoney, todayVN } from "@/lib/format";
import { useProfile } from "@/components/ProfileProvider";
import { ProductPicker } from "@/components/ProductPicker";
import { SalesTabs } from "@/components/SalesTabs";
import { SaleLines, addLine, linesTotal, linesUnits, toRpcItems, type SaleLine } from "@/components/SaleLines";
import { ActionBar, Button, Empty, Notice, PageHeader } from "@/components/ui";
import { IconBack, IconCalendar, IconNext } from "@/components/icons";

export default function SoCuoiNgayPage() {
  const { isOwner } = useProfile();
  const { products, reload } = useCatalog();
  const today = todayVN();
  const minDay = isOwner ? addDays(today, -60) : addDays(today, -7);
  const [day, setDay] = useState(today);
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const save = async () => {
    setMsg(null);
    if (lines.length === 0) return setMsg({ kind: "error", text: "Sổ đang trống" });
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("create_sale", {
      p_items: toRpcItems(lines),
      p_sale_date: day,
      p_source: "daybook",
      p_note: "Nhập từ sổ tay",
    });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setMsg({ kind: "success", text: `Đã lưu sổ ${fmtDateShort(day)} · ${fmtMoney(linesTotal(lines))} · tồn kho và báo cáo đã cập nhật.` });
    setLines([]);
    reload();
  };

  const navBtn = "flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-surface disabled:opacity-40";

  return (
    <>
      <PageHeader title="Bán hàng">
        <SalesTabs />
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Ngày trước" className={navBtn} disabled={day <= minDay} onClick={() => setDay(addDays(day, -1))}>
            <IconBack size={20} />
          </button>
          <label className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent-soft text-[15px] font-bold text-accent-dark">
            <IconCalendar />
            {fmtDateLong(day)}
            <input
              type="date"
              aria-label="Chọn ngày"
              value={day}
              min={minDay}
              max={today}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="absolute inset-0 opacity-0"
            />
          </label>
          <button type="button" aria-label="Ngày sau" className={navBtn} disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>
            <IconNext size={20} />
          </button>
        </div>
        <ProductPicker
          products={products}
          onPick={(p) => setLines((ls) => addLine(ls, p))}
          actionLabel={(p) => (lines.some((l) => l.product.id === p.id) ? "+1" : "Thêm")}
        />
      </PageHeader>

      <main className="flex flex-col gap-2 px-4 pb-44 pt-3">
        <p className="text-[13px] text-muted">
          Tìm sản phẩm ở ô trên để thêm từng dòng trong sổ tay. Giá tự điền theo giá bán, sửa lại nếu đã giảm cho khách.
        </p>
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        {lines.length === 0 && <Empty>Sổ ngày {fmtDateShort(day)} chưa có dòng nào.</Empty>}
        <SaleLines lines={lines} onChange={setLines} numbered />
      </main>

      <ActionBar>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col">
            <span className="text-[13px] text-muted">
              {lines.length} dòng · {linesUnits(lines)} sản phẩm
            </span>
            <span className="text-2xl font-extrabold text-accent">{fmtMoney(linesTotal(lines))}</span>
          </div>
          <Button onClick={save} disabled={busy || lines.length === 0} className="px-6">
            {busy ? "Đang lưu…" : "Lưu sổ"}
          </Button>
        </div>
      </ActionBar>
    </>
  );
}
