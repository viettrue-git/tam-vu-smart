"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { addDays, errMsg, fmtDateShort, fmtMoney, todayVN } from "@/lib/format";
import { Card, Loading, Notice, OwnerOnly, PageHeader, Segmented, cx } from "@/components/ui";
import { IconDownload } from "@/components/icons";

type Period = "today" | "7d" | "30d" | "month";
type Summary = { revenue: number; profit: number; orders: number; units: number };
type Daily = { day: string; revenue: number; profit: number };
type Top = { product_id: number; name: string; qty: number; revenue: number };
type Slow = { product_id: number; name: string; stock: number };

function range(p: Period): [string, string] {
  const t = todayVN();
  if (p === "today") return [t, t];
  if (p === "7d") return [addDays(t, -6), t];
  if (p === "30d") return [addDays(t, -29), t];
  return [t.slice(0, 8) + "01", t];
}

const millions = (v: number) => {
  const m = v / 1_000_000;
  return (m >= 10 ? m.toFixed(0) : m.toFixed(1)).replace(".", ",");
};

export default function BaoCaoPage() {
  return (
    <OwnerOnly>
      <Report />
    </OwnerOnly>
  );
}

function Report() {
  const [period, setPeriod] = useState<Period>("7d");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [daily, setDaily] = useState<Daily[]>([]);
  const [top, setTop] = useState<Top[]>([]);
  const [slow, setSlow] = useState<Slow[]>([]);
  const [debt, setDebt] = useState(0);
  const [needStock, setNeedStock] = useState(0);
  const [expenses, setExpenses] = useState<{ status: "loading" | "ready" | "missing"; total: number }>({
    status: "loading",
    total: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowser();
    const [from, to] = range(period);
    setSummary(null);
    setExpenses({ status: "loading", total: 0 });
    (async () => {
      try {
        const [s, d, t, exp] = await Promise.all([
          sb.rpc("report_summary", { p_from: from, p_to: to }),
          sb.rpc("report_daily", { p_from: from, p_to: to }),
          sb.rpc("report_top_products", { p_from: from, p_to: to, p_limit: 5 }),
          sb.from("expenses").select("amount").gte("expense_date", from).lte("expense_date", to),
        ]);
        if (s.error) throw s.error;
        if (d.error) throw d.error;
        if (t.error) throw t.error;
        setSummary((s.data as Summary[])[0]);
        setDaily(d.data as Daily[]);
        setTop(t.data as Top[]);
        // Bảng chi phí là tính năng mới: nếu chưa chạy migration 0005,
        // báo cáo bán hàng vẫn hiện bình thường, chỉ thiếu phần chi phí.
        if (exp.error) {
          setExpenses({ status: "missing", total: 0 });
        } else {
          setExpenses({
            status: "ready",
            total: (exp.data ?? []).reduce((sum: number, r: { amount: number }) => sum + r.amount, 0),
          });
        }
      } catch (e) {
        setError(errMsg(e));
      }
    })();
  }, [period]);

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.rpc("report_slow_products", { p_days: 30 }).then(({ data }) => setSlow((data as Slow[]) ?? []));
    sb.from("suppliers").select("debt").then(({ data }) => setDebt((data ?? []).reduce((s: number, r: { debt: number }) => s + r.debt, 0)));
    sb.from("products")
      .select("stock, min_stock")
      .eq("active", true)
      .then(({ data }) => setNeedStock((data ?? []).filter((p: { stock: number; min_stock: number }) => p.stock <= p.min_stock).length));
  }, []);

  const exportCsv = async () => {
    setExporting(true);
    const [from, to] = range(period);
    const { data, error } = await supabaseBrowser()
      .from("sales")
      .select("id, sale_date, source, payment_method, customer, sale_items(qty, unit_price, products(code, name))")
      .eq("status", "done")
      .gte("sale_date", from)
      .lte("sale_date", to)
      .order("sale_date");
    setExporting(false);
    if (error) return setError(errMsg(error));
    type Row = {
      id: number;
      sale_date: string;
      source: string;
      payment_method: string;
      customer: string;
      sale_items: { qty: number; unit_price: number; products: { code: string; name: string } | null }[];
    };
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Ngày", "Mã đơn", "Nguồn", "Thanh toán", "Khách hàng", "Mã SP", "Sản phẩm", "Số lượng", "Đơn giá", "Thành tiền"]];
    (data as unknown as Row[]).forEach((s) =>
      s.sale_items.forEach((it) =>
        rows.push([
          s.sale_date,
          String(s.id),
          s.source === "daybook" ? "Sổ cuối ngày" : "Tại quầy",
          s.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản",
          s.customer,
          it.products?.code ?? "",
          it.products?.name ?? "",
          String(it.qty),
          String(it.unit_price),
          String(it.qty * it.unit_price),
        ])
      )
    );
    const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ban-hang_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const max = Math.max(1, ...daily.map((d) => d.revenue));
  const today = todayVN();
  const showValues = daily.length <= 10;

  return (
    <>
      <PageHeader
        title="Báo cáo"
        right={
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting}
            className="flex h-10 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-text-2"
          >
            <IconDownload />
            {exporting ? "Đang xuất…" : "Xuất Excel"}
          </button>
        }
      >
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: "today", label: "Hôm nay" },
            { value: "7d", label: "7 ngày" },
            { value: "30d", label: "30 ngày" },
            { value: "month", label: "Tháng này" },
          ]}
        />
      </PageHeader>

      <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
        {error && <Notice kind="error">{error}</Notice>}
        {summary && expenses.status === "missing" && (
          <Notice kind="info">
            Chưa bật bảng chi phí trên Supabase nên lãi sau chi phí chưa được tính. Hãy chạy file
            supabase/migrations/0005_expenses.sql trong SQL Editor.
          </Notice>
        )}
        {!summary && !error && <Loading />}
        {summary && (
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 rounded-2xl bg-sky p-3.5 text-sky-ink">
              <span className="text-[13px] text-[#24506B]">Doanh thu</span>
              <span className="text-[22px] font-extrabold">{fmtMoney(summary.revenue)}</span>
            </div>
            <Kpi label="Lãi gộp" value={fmtMoney(summary.profit)} />
            <Kpi
              label="Chi phí vận hành"
              value={expenses.status === "ready" ? fmtMoney(expenses.total) : "—"}
              danger={expenses.status === "ready" && expenses.total > 0}
            />
            <Kpi
              label="Lãi sau chi phí"
              value={expenses.status === "ready" ? fmtMoney(summary.profit - expenses.total) : "—"}
              accent={expenses.status === "ready" && summary.profit - expenses.total >= 0}
              danger={expenses.status === "ready" && summary.profit - expenses.total < 0}
            />
            <Kpi label="Số đơn" value={String(summary.orders)} />
            <Kpi label="Sản phẩm đã bán" value={String(summary.units)} />
          </div>
        )}

        {period !== "today" && daily.length > 0 && (
          <Card className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold">Doanh thu theo ngày</h2>
              <span className="text-xs text-muted">triệu đồng</span>
            </div>
            <div
              role="img"
              aria-label={"Doanh thu theo ngày: " + daily.map((d) => `${fmtDateShort(d.day)} ${millions(d.revenue)} triệu`).join(", ")}
              className="flex h-40 items-end gap-1 border-b border-line-strong"
            >
              {daily.map((d) => {
                const on = d.day === today;
                return (
                  <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${fmtDateShort(d.day)}: ${fmtMoney(d.revenue)}`}>
                    {showValues && (
                      <span className={cx("text-[11px]", on ? "font-extrabold text-accent-dark" : "font-semibold text-text-2")}>
                        {d.revenue ? millions(d.revenue) : "0"}
                      </span>
                    )}
                    <div
                      className={cx("w-full max-w-10 rounded-t-md", on ? "bg-accent" : "bg-sky")}
                      style={{ height: `${Math.max(2, Math.round((d.revenue / max) * 120))}px` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="-mt-1.5 flex justify-between text-[11px] text-muted">
              <span>{fmtDateShort(daily[0].day)}</span>
              {daily.length > 2 && <span>{fmtDateShort(daily[Math.floor(daily.length / 2)].day)}</span>}
              <span>{fmtDateShort(daily[daily.length - 1].day)}</span>
            </div>
          </Card>
        )}

        <Card className="flex flex-col gap-2.5">
          <h2 className="text-base font-bold">Bán chạy nhất</h2>
          {top.length === 0 && <p className="text-sm text-muted">Chưa có dữ liệu bán trong kỳ này.</p>}
          {top.map((t) => (
            <div key={t.product_id} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-sm">
                <span>{t.name}</span>
                <span className="shrink-0 font-bold">{t.qty} chiếc</span>
              </div>
              <div className="h-2 rounded bg-chip">
                <div className="h-2 rounded bg-accent" style={{ width: `${Math.round((t.qty / top[0].qty) * 100)}%` }} />
              </div>
            </div>
          ))}
        </Card>

        <Card className="flex flex-col">
          <h2 className="mb-1 text-base font-bold">Cần chú ý</h2>
          <AttRow
            href="/chi-phi"
            label="Chi phí vận hành trong kỳ"
            value={expenses.status === "ready" ? fmtMoney(expenses.total) : "Chưa bật"}
            cls={expenses.status === "ready" && expenses.total > 0 ? "text-danger" : undefined}
          />
          <AttRow href="/ton-kho" label="Sắp hết / hết hàng" value={`${needStock} mặt hàng`} cls="text-danger" />
          <AttRow href="/cai-dat/nha-cung-cap" label="Công nợ nhà cung cấp" value={fmtMoney(debt)} />
          {slow.slice(0, 3).map((s) => (
            <AttRow key={s.product_id} href={`/san-pham/${s.product_id}`} label={`Bán chậm: ${s.name}`} value={`0 bán / 30 ngày`} cls="text-warn" />
          ))}
        </Card>
      </main>
    </>
  );
}

function Kpi({
  label,
  value,
  accent,
  danger,
}: {
  label: string;
  value: string;
  accent?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-3.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className={cx("text-[22px] font-extrabold", accent && "text-accent-dark", danger && "text-danger")}>
        {value}
      </span>
    </div>
  );
}

function AttRow({ href, label, value, cls }: { href: string; label: string; value: string; cls?: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 border-b border-chip py-2.5 text-sm last:border-0">
      <span>{label}</span>
      <span className={cx("shrink-0 font-bold", cls)}>{value}</span>
    </Link>
  );
}
