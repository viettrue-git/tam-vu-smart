"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useCatalog } from "@/lib/useCatalog";
import { errMsg, fmtMoney } from "@/lib/format";
import { stockState, type Product, type StockState } from "@/lib/types";
import { useProfile } from "@/components/ProfileProvider";
import { searchProducts } from "@/components/ProductPicker";
import { Button, Empty, Input, Loading, Notice, PageHeader, Segmented, cx } from "@/components/ui";
import { IconSearch } from "@/components/icons";

type Tab = "need" | "ok" | "all";
const COLORS: Record<StockState, { num: string; bar: string; tag: string; label: string }> = {
  out: { num: "text-danger", bar: "bg-danger", tag: "bg-danger-soft text-danger", label: "Hết hàng" },
  low: { num: "text-warn", bar: "bg-warn-bar", tag: "bg-warn-soft text-warn", label: "Sắp hết" },
  ok: { num: "text-accent-dark", bar: "bg-accent", tag: "bg-accent-soft text-accent-dark", label: "Đủ hàng" },
};

export default function TonKhoPage() {
  const { isOwner } = useProfile();
  const { products, loading, error, reload } = useCatalog();
  const [tab, setTab] = useState<Tab>("need");
  const [q, setQ] = useState("");
  const [value, setValue] = useState<number | null>(null);
  const [checking, setChecking] = useState<number | null>(null);

  useEffect(() => {
    if (!isOwner) return;
    supabaseBrowser().rpc("inventory_value").then(({ data }) => setValue((data as number) ?? 0));
  }, [isOwner, products]);

  const counts = useMemo(() => {
    const c = { low: 0, out: 0 };
    products.forEach((p) => {
      const s = stockState(p);
      if (s !== "ok") c[s]++;
    });
    return c;
  }, [products]);

  const list = useMemo(() => {
    const rank: Record<StockState, number> = { out: 0, low: 1, ok: 2 };
    return searchProducts(products, q)
      .filter((p) => {
        const s = stockState(p);
        return tab === "all" || (tab === "need" ? s !== "ok" : s === "ok");
      })
      .sort((a, b) => rank[stockState(a)] - rank[stockState(b)] || a.stock - b.stock);
  }, [products, tab, q]);

  return (
    <>
      <PageHeader title="Tồn kho">
        <div className="grid grid-cols-3 gap-2">
          <Tile label="Mặt hàng" value={products.length} cls="bg-bg" />
          <Tile label="Sắp hết" value={counts.low} cls="bg-warn-soft text-warn" />
          <Tile label="Hết hàng" value={counts.out} cls="bg-danger-soft text-danger" />
        </div>
        {isOwner && (
          <div className="flex items-center justify-between rounded-xl bg-accent-soft px-3 py-2.5 text-accent-dark">
            <span className="text-sm">Giá trị tồn kho (theo giá nhập)</span>
            <span className="text-base font-extrabold">{value == null ? "…" : fmtMoney(value)}</span>
          </div>
        )}
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "need", label: `Cần nhập (${counts.low + counts.out})` },
            { value: "ok", label: "Đủ hàng" },
            { value: "all", label: "Tất cả" },
          ]}
        />
        <label className="flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-[#F9FAFB] px-3">
          <IconSearch size={18} className="text-muted" />
          <span className="sr-only">Lọc sản phẩm</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lọc theo tên, mã…" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
      </PageHeader>

      <main className="flex flex-col gap-2 px-4 pb-6 pt-3">
        {error && <Notice kind="error">{error}</Notice>}
        {loading && <Loading />}
        {!loading && list.length === 0 && <Empty>Không có sản phẩm nào ở mục này.</Empty>}
        {list.map((p) => (
          <StockRow
            key={p.id}
            p={p}
            isOwner={isOwner}
            checking={checking === p.id}
            onCheck={() => setChecking(checking === p.id ? null : p.id)}
            onDone={() => {
              setChecking(null);
              reload();
            }}
          />
        ))}
      </main>
    </>
  );
}

function Tile({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={cx("flex flex-col gap-0.5 rounded-xl p-2.5", cls)}>
      <span className="text-xs opacity-90">{label}</span>
      <span className="text-xl font-extrabold">{value}</span>
    </div>
  );
}

function StockRow({
  p,
  isOwner,
  checking,
  onCheck,
  onDone,
}: {
  p: Product;
  isOwner: boolean;
  checking: boolean;
  onCheck: () => void;
  onDone: () => void;
}) {
  const s = stockState(p);
  const c = COLORS[s];
  const pct = Math.min(100, Math.round((p.stock / Math.max(1, p.min_stock * 3)) * 100));
  const [count, setCount] = useState(String(p.stock));
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const saveCheck = async () => {
    setErr(null);
    const n = parseInt(count, 10);
    if (isNaN(n) || n < 0) return setErr("Số đếm không hợp lệ");
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("adjust_stock", { p_product_id: p.id, p_new_stock: n, p_reason: reason.trim() });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    onDone();
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/san-pham/${p.id}`} className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[15px] font-semibold">{p.name}</span>
          <span className="text-xs text-muted">
            {p.code} · tối thiểu {p.min_stock}
          </span>
        </Link>
        <span className={cx("text-[22px] font-extrabold", c.num)}>{p.stock}</span>
      </div>
      <div className="h-2 overflow-hidden rounded bg-chip">
        <div className={cx("h-2 rounded", c.bar)} style={{ width: `${s === "out" ? 0 : Math.max(pct, 4)}%` }} />
      </div>
      <div className="flex items-center justify-between">
        <span className={cx("rounded-lg px-2 py-1 text-xs font-bold", c.tag)}>{c.label}</span>
        {isOwner && (
          <div className="flex gap-3">
            <button type="button" onClick={onCheck} className="min-h-8 text-[13px] font-bold text-text-2">
              {checking ? "Đóng" : "Kiểm kho"}
            </button>
            {s !== "ok" && (
              <Link href="/nhap-hang" className="flex min-h-8 items-center text-[13px] font-bold text-accent-dark">
                Nhập thêm →
              </Link>
            )}
          </div>
        )}
      </div>
      {checking && (
        <div className="flex flex-col gap-2 border-t border-chip pt-2.5">
          <span className="text-sm font-semibold text-text-2">Số đếm thực tế</span>
          <div className="flex gap-2">
            <Input inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))} className="w-24" aria-label="Số đếm thực tế" />
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do (hỏng, thất lạc…)" className="flex-1" aria-label="Lý do" />
          </div>
          {err && <span className="text-sm font-semibold text-danger">{err}</span>}
          <Button onClick={saveCheck} disabled={busy}>
            {busy ? "Đang lưu…" : `Cập nhật tồn kho${count !== String(p.stock) ? ` (${Number(count) - p.stock >= 0 ? "+" : ""}${Number(count) - p.stock})` : ""}`}
          </Button>
        </div>
      )}
    </div>
  );
}
