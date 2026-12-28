"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useCatalog } from "@/lib/useCatalog";
import { addDays, errMsg, fmtMoney, todayVN } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductPicker } from "@/components/ProductPicker";
import { CategoryChips, ProductGrid } from "@/components/ProductGrid";
import { SalesTabs } from "@/components/SalesTabs";
import { SaleLines, addLine, linesTotal, linesUnits, setLineQty, toRpcItems, type SaleLine } from "@/components/SaleLines";
import { ActionBar, Button, Card, Choice, Empty, Field, Input, Loading, Notice, PageHeader } from "@/components/ui";
import { IconBack } from "@/components/icons";

export default function BanHangPage() {
  return (
    <Suspense>
      <CounterSale />
    </Suspense>
  );
}

const HOT = "__hot";
const ALL = "__all";

/** Id các sản phẩm bán nhiều nhất 30 ngày qua (tính trên máy từ các đơn đã bán). */
function useBestSellers(limit = 12) {
  const [ids, setIds] = useState<number[] | null>(null);
  useEffect(() => {
    supabaseBrowser()
      .from("sale_items")
      .select("product_id, qty, sales!inner(sale_date, status)")
      .gte("sales.sale_date", addDays(todayVN(), -30))
      .eq("sales.status", "done")
      .then(({ data }) => {
        const sum = new Map<number, number>();
        for (const r of (data ?? []) as { product_id: number; qty: number }[]) sum.set(r.product_id, (sum.get(r.product_id) ?? 0) + r.qty);
        setIds([...sum.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id));
      });
  }, [limit]);
  return ids;
}

function CounterSale() {
  const params = useSearchParams();
  const router = useRouter();
  const { products, categories, loading, reload } = useCatalog();
  const bestIds = useBestSellers();
  const [view, setView] = useState<"pick" | "order">("pick");
  const [cat, setCat] = useState<string | null>(null);
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [pay, setPay] = useState<"cash" | "transfer">("cash");
  const [customer, setCustomer] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string; saleId?: number } | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);
  const addedFromUrl = useRef(false);

  useEffect(() => {
    supabaseBrowser()
      .from("store_settings")
      .select("auto_print")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => setAutoPrint(!!data?.auto_print));
  }, []);

  // Mở từ trang chi tiết: /ban-hang?add=12 → thêm vào đơn và mở luôn bước xem đơn.
  useEffect(() => {
    const add = params.get("add");
    if (!add || addedFromUrl.current || products.length === 0) return;
    const p = products.find((x) => x.id === Number(add));
    if (p && p.stock > 0) {
      setLines((ls) => addLine(ls, p));
      setView("order");
    }
    addedFromUrl.current = true;
  }, [params, products]);

  // Đơn trống thì quay về bước chọn hàng.
  useEffect(() => {
    if (lines.length === 0) setView("pick");
  }, [lines.length]);

  const bestSellers = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return (bestIds ?? []).map((id) => byId.get(id)).filter((p): p is Product => !!p);
  }, [products, bestIds]);

  const chipOptions = useMemo(() => {
    const used = new Set(products.map((p) => p.category_id));
    return [
      ...(bestSellers.length ? [{ value: HOT, label: "Bán chạy" }] : []),
      { value: ALL, label: "Tất cả" },
      ...categories.filter((c) => used.has(c.id)).map((c) => ({ value: String(c.id), label: c.name })),
    ];
  }, [products, categories, bestSellers.length]);

  // Mặc định: "Bán chạy" nếu đã có số liệu, không thì "Tất cả".
  const activeCat = cat ?? (bestIds === null ? null : bestSellers.length ? HOT : ALL);

  const shown = useMemo(() => {
    if (activeCat === HOT) return bestSellers;
    if (activeCat === ALL || activeCat === null) return products;
    return products.filter((p) => String(p.category_id) === activeCat);
  }, [activeCat, bestSellers, products]);

  const qtyOf = (id: number) => lines.find((l) => l.product.id === id)?.qty ?? 0;
  const add = (p: Product, qty = 1) => {
    setMsg(null);
    setLines((ls) => addLine(ls, p, qty));
  };
  const setQty = (p: Product, qty: number) => setLines((ls) => setLineQty(ls, p, qty));
  const sub = (p: Product) =>
    setLines((ls) => ls.flatMap((l) => (l.product.id !== p.id ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [])));

  const total = linesTotal(lines);
  const units = linesUnits(lines);

  const save = async () => {
    setMsg(null);
    if (lines.length === 0) return setMsg({ kind: "error", text: "Chưa có sản phẩm trong đơn" });
    setBusy(true);
    const { data, error } = await supabaseBrowser().rpc("create_sale", {
      p_items: toRpcItems(lines),
      p_payment: pay,
      p_customer: customer.trim(),
      p_source: "counter",
    });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setLines([]);
    setCustomer("");
    setPay("cash");
    reload();
    if (autoPrint) return router.push(`/in/hoa-don/${data}?print=1`);
    setMsg({ kind: "success", text: `Đã lưu đơn #${data} · ${fmtMoney(total)} · tồn kho đã được trừ.`, saleId: data as number });
  };

  const notice = msg && (
    <Notice kind={msg.kind}>
      {msg.text}
      {msg.saleId && (
        <Link href={`/in/hoa-don/${msg.saleId}?print=1`} className="mt-2 flex min-h-11 items-center justify-center rounded-xl bg-surface font-bold text-accent">
          In hóa đơn
        </Link>
      )}
    </Notice>
  );

  return (
    <>
      <PageHeader title="Bán hàng">
        <SalesTabs />
        <ProductPicker products={products} onPick={add} withQty placeholder="Tìm tên hoặc mã…" />
      </PageHeader>

      {view === "pick" ? (
        <main className="flex flex-col gap-3 px-4 pb-44 pt-3">
          {notice}
          {activeCat !== null && <CategoryChips options={chipOptions} value={activeCat} onChange={setCat} />}
          {loading && products.length === 0 && <Loading />}
          {!loading && shown.length === 0 && <Empty>Chưa có sản phẩm trong mục này.</Empty>}
          <ProductGrid products={shown} qtyOf={qtyOf} onAdd={add} onSub={sub} onSetQty={setQty} />
        </main>
      ) : (
        <main className="flex flex-col gap-2.5 px-4 pb-44 pt-3">
          <button
            type="button"
            onClick={() => setView("pick")}
            className="-ml-1 flex min-h-11 items-center gap-1 self-start text-[15px] font-bold text-accent"
          >
            <IconBack size={20} /> Chọn thêm sản phẩm
          </button>
          {notice}
          <SaleLines lines={lines} onChange={setLines} />
          <Card className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-text-2">Thanh toán</span>
              <div className="grid grid-cols-2 gap-2">
                <Choice active={pay === "cash"} onClick={() => setPay("cash")}>Tiền mặt</Choice>
                <Choice active={pay === "transfer"} onClick={() => setPay("transfer")}>Chuyển khoản</Choice>
              </div>
            </div>
            <Field label="Khách hàng (không bắt buộc)">
              <Input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Tên hoặc SĐT – để tra bảo hành" />
            </Field>
          </Card>
        </main>
      )}

      <ActionBar>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col">
            <span className="text-[13px] text-muted">
              {units} sản phẩm{view === "order" && ` · ${pay === "cash" ? "Tiền mặt" : "Chuyển khoản"}`}
            </span>
            <span className="text-2xl font-extrabold text-accent">{fmtMoney(total)}</span>
          </div>
          {view === "pick" ? (
            <Button onClick={() => setView("order")} disabled={lines.length === 0} className="px-6">
              Xem đơn ›
            </Button>
          ) : (
            <Button onClick={save} disabled={busy} className="px-7">
              {busy ? "Đang lưu…" : "Lưu đơn"}
            </Button>
          )}
        </div>
      </ActionBar>
    </>
  );
}
