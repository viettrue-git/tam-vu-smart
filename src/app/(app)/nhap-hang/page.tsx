"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useCatalog } from "@/lib/useCatalog";
import { errMsg, fmtDateShort, fmtMoney, fmtNum, parseMoney, todayVN } from "@/lib/format";
import type { Product, Supplier } from "@/lib/types";
import { ProductPicker } from "@/components/ProductPicker";
import { ActionBar, Button, Card, Choice, Field, Input, Notice, OwnerOnly, PageHeader, QtyStepper, Select } from "@/components/ui";
import { IconX } from "@/components/icons";

type Line = { product: Product; qty: number; cost: number };
type PayMode = "full" | "half" | "debt" | "custom";
type Recent = { id: number; purchase_date: string; total: number; paid: number; suppliers: { name: string } | null };

export default function NhapHangPage() {
  return (
    <>
      <PageHeader title="Nhập hàng" />
      <OwnerOnly>
        <PurchaseForm />
      </OwnerOnly>
    </>
  );
}

function PurchaseForm() {
  const { products, reload } = useCatalog();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [newSupplier, setNewSupplier] = useState("");
  const [day, setDay] = useState(todayVN());
  const [lines, setLines] = useState<Line[]>([]);
  const [payMode, setPayMode] = useState<PayMode>("full");
  const [customPaid, setCustomPaid] = useState("");
  const [note, setNote] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const loadMeta = useCallback(async () => {
    const sb = supabaseBrowser();
    const [s, r] = await Promise.all([
      sb.from("suppliers").select("*").order("name"),
      sb.from("purchases").select("id, purchase_date, total, paid, suppliers(name)").order("created_at", { ascending: false }).limit(8),
    ]);
    setSuppliers((s.data as Supplier[]) ?? []);
    setRecent((r.data as unknown as Recent[]) ?? []);
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const total = lines.reduce((s, l) => s + l.qty * l.cost, 0);
  const paid = payMode === "full" ? total : payMode === "half" ? Math.round(total / 2) : payMode === "debt" ? 0 : Math.min(parseMoney(customPaid), total);
  const supplier = suppliers.find((s) => String(s.id) === supplierId);

  const addProduct = (p: Product) =>
    setLines((ls) =>
      ls.some((l) => l.product.id === p.id)
        ? ls.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l))
        : [...ls, { product: p, qty: 1, cost: p.cost ?? 0 }]
    );

  const save = async () => {
    setMsg(null);
    if (lines.length === 0) return setMsg({ kind: "error", text: "Phiếu nhập chưa có sản phẩm" });
    if (lines.some((l) => l.cost <= 0)) return setMsg({ kind: "error", text: "Có sản phẩm chưa nhập giá nhập" });
    setBusy(true);
    const sb = supabaseBrowser();
    try {
      let sid: number | null = supplierId === "new" ? null : supplierId ? Number(supplierId) : null;
      if (supplierId === "new") {
        if (!newSupplier.trim()) throw new Error("Nhập tên nhà cung cấp mới");
        const { data, error } = await sb.from("suppliers").insert({ name: newSupplier.trim() }).select("id").single();
        if (error) throw error;
        sid = data.id;
      }
      if (!sid && paid < total) throw new Error("Muốn ghi nợ cần chọn nhà cung cấp");
      const { data, error } = await sb.rpc("create_purchase", {
        p_supplier_id: sid,
        p_items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty, unit_cost: l.cost })),
        p_paid: paid,
        p_purchase_date: day,
        p_note: note.trim(),
      });
      if (error) throw error;
      setMsg({ kind: "success", text: `Đã lưu phiếu PN-${data} · ${fmtMoney(total)} · đã cộng vào tồn kho.` });
      setLines([]);
      setNote("");
      setNewSupplier("");
      if (supplierId === "new") setSupplierId(String(sid));
      reload();
      loadMeta();
    } catch (e) {
      setMsg({ kind: "error", text: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-44 pt-3">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <Card className="flex flex-col gap-3">
        <Field label="Nhà cung cấp">
          <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">— Không chọn —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.debt > 0 ? ` (đang nợ ${fmtMoney(s.debt)})` : ""}
              </option>
            ))}
            <option value="new">+ Thêm nhà cung cấp mới</option>
          </Select>
        </Field>
        {supplierId === "new" && (
          <Input value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} placeholder="Tên nhà cung cấp mới" />
        )}
        <Field label="Ngày nhập">
          <Input type="date" value={day} max={todayVN()} onChange={(e) => setDay(e.target.value)} />
        </Field>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Hàng nhập ({lines.length})</h2>
        <div className="flex gap-4">
          <Link href="/nhap-hang/import" className="text-sm font-bold text-accent">
            Nhập từ Excel
          </Link>
          <Link href="/san-pham/moi" className="text-sm font-bold text-accent">
            + Tạo SP mới
          </Link>
        </div>
      </div>
      <ProductPicker products={products} onPick={addProduct} showStock={false} placeholder="Tìm sản phẩm cần nhập…" />

      {lines.map((l, i) => (
        <div key={l.product.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold">{l.product.name}</span>
              <span className="text-xs text-muted">
                Tồn {l.product.stock} → {l.product.stock + l.qty}
              </span>
            </div>
            <button
              type="button"
              aria-label="Xoá dòng"
              onClick={() => setLines(lines.filter((_, j) => j !== i))}
              className="-mr-1 -mt-1 flex h-10 w-10 items-center justify-center text-muted"
            >
              <IconX size={20} />
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <QtyStepper value={l.qty} onChange={(qty) => setLines(lines.map((x, j) => (j === i ? { ...x, qty } : x)))} />
            <span className="text-[13px] text-muted">×</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Giá nhập"
              value={fmtNum(l.cost)}
              onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, cost: parseMoney(e.target.value) } : x)))}
              className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong px-2.5 text-right text-base font-semibold"
            />
            <span className="text-sm text-muted">đ</span>
          </div>
          <div className="flex justify-between border-t border-chip pt-2 text-sm">
            <span className="text-muted">Thành tiền</span>
            <span className="font-bold">{fmtMoney(l.qty * l.cost)}</span>
          </div>
        </div>
      ))}

      {lines.length > 0 && (
        <Card className="flex flex-col gap-2.5">
          <div className="flex justify-between text-[15px]">
            <span className="text-muted">Tổng tiền hàng</span>
            <span className="font-extrabold">{fmtMoney(total)}</span>
          </div>
          <span className="text-sm font-semibold text-text-2">Đã trả nhà cung cấp</span>
          <div className="grid grid-cols-4 gap-2">
            <Choice active={payMode === "full"} onClick={() => setPayMode("full")}>Trả đủ</Choice>
            <Choice active={payMode === "half"} onClick={() => setPayMode("half")}>Một nửa</Choice>
            <Choice active={payMode === "debt"} onClick={() => setPayMode("debt")}>Ghi nợ</Choice>
            <Choice active={payMode === "custom"} onClick={() => setPayMode("custom")}>Số khác</Choice>
          </div>
          {payMode === "custom" && (
            <Input inputMode="numeric" value={customPaid} onChange={(e) => setCustomPaid(fmtNum(parseMoney(e.target.value)))} placeholder="Số tiền đã trả" />
          )}
          <div className="flex justify-between text-[15px]">
            <span className="text-muted">Đã trả</span>
            <span className="font-bold">{fmtMoney(paid)}</span>
          </div>
          <div className="flex justify-between text-[15px]">
            <span className="text-muted">Ghi nợ thêm{supplier ? ` (${supplier.name})` : ""}</span>
            <span className={total - paid > 0 ? "font-extrabold text-warn" : "font-bold text-accent-dark"}>{fmtMoney(total - paid)}</span>
          </div>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú (không bắt buộc)" />
        </Card>
      )}

      {recent.length > 0 && (
        <Card>
          <h3 className="mb-1 text-base font-bold">Phiếu nhập gần đây</h3>
          {recent.map((r) => (
            <div key={r.id} className="flex justify-between gap-2 border-b border-chip py-2.5 text-sm last:border-0">
              <span>
                <b>PN-{r.id}</b> · {fmtDateShort(r.purchase_date)} · {r.suppliers?.name ?? "Không rõ NCC"}
              </span>
              <span className="text-right">
                <span className="font-bold">{fmtMoney(r.total)}</span>
                {r.total > r.paid && <span className="block text-xs text-warn">nợ {fmtMoney(r.total - r.paid)}</span>}
              </span>
            </div>
          ))}
        </Card>
      )}

      <ActionBar>
        <Button className="w-full" onClick={save} disabled={busy || lines.length === 0}>
          {busy ? "Đang lưu…" : `Lưu phiếu & cộng vào kho${total ? ` · ${fmtMoney(total)}` : ""}`}
        </Button>
      </ActionBar>
    </main>
  );
}
