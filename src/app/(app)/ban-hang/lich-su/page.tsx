"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { addDays, errMsg, fmtDateLong, fmtDateTime, fmtMoney, todayVN } from "@/lib/format";
import { useProfile } from "@/components/ProfileProvider";
import { SalesTabs } from "@/components/SalesTabs";
import { Card, Empty, Loading, Notice, PageHeader, cx } from "@/components/ui";
import { IconBack, IconCalendar, IconNext } from "@/components/icons";

type SaleRow = {
  id: number;
  sale_date: string;
  source: "counter" | "daybook" | "online";
  payment_method: "cash" | "transfer";
  customer: string;
  total: number;
  status: "done" | "cancelled";
  created_by: string;
  created_at: string;
  sale_items: { qty: number; unit_price: number; products: { name: string } | null }[];
};

export default function LichSuPage() {
  const { isOwner, id: myId } = useProfile();
  const today = todayVN();
  const [day, setDay] = useState(today);
  const [sales, setSales] = useState<SaleRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setSales(null);
    const { data, error } = await supabaseBrowser()
      .from("sales")
      .select("id, sale_date, source, payment_method, customer, total, status, created_by, created_at, sale_items(qty, unit_price, products(name))")
      .eq("sale_date", day)
      .order("created_at", { ascending: false });
    if (error) setError(errMsg(error));
    setSales((data as unknown as SaleRow[]) ?? []);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (s: SaleRow) => {
    if (!confirm(`Huỷ đơn #${s.id} (${fmtMoney(s.total)})? Hàng sẽ được cộng lại vào kho.`)) return;
    const { error } = await supabaseBrowser().rpc("cancel_sale", { p_sale_id: s.id });
    if (error) return setError(errMsg(error));
    load();
  };

  const done = (sales ?? []).filter((s) => s.status === "done");
  const dayTotal = done.reduce((sum, s) => sum + s.total, 0);
  const navBtn = "flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-surface disabled:opacity-40";

  return (
    <>
      <PageHeader title="Bán hàng">
        <SalesTabs />
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Ngày trước" className={navBtn} onClick={() => setDay(addDays(day, -1))}>
            <IconBack size={20} />
          </button>
          <label className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent-soft text-[15px] font-bold text-accent-dark">
            <IconCalendar />
            {fmtDateLong(day)}
            <input type="date" aria-label="Chọn ngày" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} className="absolute inset-0 opacity-0" />
          </label>
          <button type="button" aria-label="Ngày sau" className={navBtn} disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>
            <IconNext size={20} />
          </button>
        </div>
      </PageHeader>

      <main className="flex flex-col gap-2.5 px-4 pb-6 pt-3">
        {error && <Notice kind="error">{error}</Notice>}
        {sales && (
          <div className="flex justify-between rounded-2xl bg-surface px-3.5 py-3 text-[15px]">
            <span className="text-muted">{done.length} đơn</span>
            <span className="font-extrabold text-accent">{fmtMoney(dayTotal)}</span>
          </div>
        )}
        {!sales && <Loading />}
        {sales?.length === 0 && <Empty>Không có đơn nào trong ngày.</Empty>}
        {sales?.map((s) => {
          const canCancel = s.status === "done" && (isOwner ||
              (s.created_by === myId &&
                new Date(s.created_at).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }) === today));
          return (
            <Card key={s.id} className={cx("flex flex-col gap-2", s.status === "cancelled" && "opacity-60")}>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold">
                  #{s.id} · {s.source === "daybook" ? "Sổ cuối ngày" : s.source === "online" ? "Online" : "Tại quầy"}
                </span>
                <span className={cx("text-base font-extrabold", s.status === "cancelled" ? "text-muted line-through" : "text-text")}>
                  {fmtMoney(s.total)}
                </span>
              </div>
              <span className="text-xs text-muted">
                {fmtDateTime(s.created_at)} · {s.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"}
                {s.customer && ` · ${s.customer}`}
                {s.status === "cancelled" && " · ĐÃ HUỶ"}
              </span>
              <ul className="flex flex-col gap-1 border-t border-chip pt-2 text-sm">
                {s.sale_items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span>
                      {it.qty} × {it.products?.name}
                    </span>
                    <span className="text-muted">{fmtMoney(it.unit_price)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-end gap-5">
                <Link href={`/in/hoa-don/${s.id}?print=1`} className="flex min-h-9 items-center text-sm font-semibold text-accent">
                  In hóa đơn
                </Link>
                {canCancel && (
                  <button type="button" onClick={() => cancel(s)} className="min-h-9 text-sm font-semibold text-danger">
                    Huỷ đơn
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </main>
    </>
  );
}
