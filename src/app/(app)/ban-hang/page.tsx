"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useCatalog } from "@/lib/useCatalog";
import { errMsg, fmtMoney } from "@/lib/format";
import { ProductPicker } from "@/components/ProductPicker";
import { SalesTabs } from "@/components/SalesTabs";
import { SaleLines, addLine, linesTotal, linesUnits, toRpcItems, type SaleLine } from "@/components/SaleLines";
import { ActionBar, Button, Card, Choice, Empty, Field, Input, Notice, PageHeader } from "@/components/ui";

export default function BanHangPage() {
  return (
    <Suspense>
      <CounterSale />
    </Suspense>
  );
}

function CounterSale() {
  const params = useSearchParams();
  const { products, reload } = useCatalog();
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [pay, setPay] = useState<"cash" | "transfer">("cash");
  const [customer, setCustomer] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string; saleId?: number } | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);
  const router = useRouter();
  const addedFromUrl = useRef(false);

  useEffect(() => {
    supabaseBrowser()
      .from("store_settings")
      .select("auto_print")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => setAutoPrint(!!data?.auto_print));
  }, []);

  // Mở từ trang chi tiết: /ban-hang?add=12
  useEffect(() => {
    const add = params.get("add");
    if (!add || addedFromUrl.current || products.length === 0) return;
    const p = products.find((x) => x.id === Number(add));
    if (p && p.stock > 0) setLines((ls) => addLine(ls, p));
    addedFromUrl.current = true;
  }, [params, products]);

  const total = linesTotal(lines);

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
    reload();
    if (autoPrint) return router.push(`/in/hoa-don/${data}?print=1`);
    setMsg({ kind: "success", text: `Đã lưu đơn #${data} · ${fmtMoney(total)} · tồn kho đã được trừ.`, saleId: data as number });
  };

  return (
    <>
      <PageHeader title="Bán hàng">
        <SalesTabs />
        <ProductPicker products={products} onPick={(p) => setLines((ls) => addLine(ls, p))} placeholder="Tìm và thêm sản phẩm…" />
      </PageHeader>

      <main className="flex flex-col gap-2.5 px-4 pb-44 pt-3">
        {msg && (
          <Notice kind={msg.kind}>
            {msg.text}
            {msg.saleId && (
              <Link href={`/in/hoa-don/${msg.saleId}?print=1`} className="mt-2 flex min-h-11 items-center justify-center rounded-xl bg-surface font-bold text-accent">
                In hóa đơn
              </Link>
            )}
          </Notice>
        )}
        {lines.length === 0 && <Empty>Chưa có sản phẩm. Tìm hoặc quét mã để thêm vào đơn.</Empty>}
        <SaleLines lines={lines} onChange={setLines} />

        {lines.length > 0 && (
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
        )}
      </main>

      <ActionBar>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col">
            <span className="text-[13px] text-muted">
              {linesUnits(lines)} sản phẩm · {pay === "cash" ? "Tiền mặt" : "Chuyển khoản"}
            </span>
            <span className="text-2xl font-extrabold text-accent">{fmtMoney(total)}</span>
          </div>
          <Button onClick={save} disabled={busy || lines.length === 0} className="px-7">
            {busy ? "Đang lưu…" : "Lưu đơn"}
          </Button>
        </div>
      </ActionBar>
    </>
  );
}
