"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtMoney, fmtNum, parseMoney } from "@/lib/format";
import type { Supplier } from "@/lib/types";
import { Button, Card, Input, Notice, OwnerOnly, PageHeader } from "@/components/ui";

export default function NhaCungCapPage() {
  return (
    <>
      <PageHeader title="Nhà cung cấp" back="/cai-dat" />
      <OwnerOnly>
        <Suppliers />
      </OwnerOnly>
    </>
  );
}

function Suppliers() {
  const [list, setList] = useState<Supplier[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payFor, setPayFor] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("suppliers").select("*").order("name");
    setList((data as Supplier[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    setMsg(null);
    if (!name.trim()) return setMsg({ kind: "error", text: "Nhập tên nhà cung cấp" });
    const { error } = await supabaseBrowser().from("suppliers").insert({ name: name.trim(), phone: phone.trim() });
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setName("");
    setPhone("");
    load();
  };

  const pay = async (s: Supplier) => {
    const v = parseMoney(amount);
    if (v <= 0) return setMsg({ kind: "error", text: "Nhập số tiền trả" });
    const { error } = await supabaseBrowser().rpc("pay_supplier", { p_supplier_id: s.id, p_amount: v, p_note: "" });
    if (error) return setMsg({ kind: "error", text: errMsg(error) });
    setMsg({ kind: "success", text: `Đã ghi trả ${fmtMoney(v)} cho ${s.name}` });
    setPayFor(null);
    setAmount("");
    load();
  };

  const totalDebt = list.reduce((s, x) => s + x.debt, 0);

  return (
    <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="flex justify-between rounded-2xl bg-warn-soft px-3.5 py-3 text-warn">
        <span>Tổng công nợ</span>
        <span className="font-extrabold">{fmtMoney(totalDebt)}</span>
      </div>

      <Card className="flex flex-col p-0">
        {list.length === 0 && <p className="p-4 text-sm text-muted">Chưa có nhà cung cấp.</p>}
        {list.map((s) => (
          <div key={s.id} className="flex flex-col gap-2 border-b border-chip px-3.5 py-3 last:border-0">
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold">{s.name}</span>
                {s.phone && (
                  <a href={`tel:${s.phone}`} className="text-xs text-accent">
                    {s.phone}
                  </a>
                )}
              </span>
              <span className={s.debt > 0 ? "font-bold text-warn" : "text-sm text-muted"}>
                {s.debt > 0 ? `Nợ ${fmtMoney(s.debt)}` : "Không nợ"}
              </span>
            </div>
            {s.debt > 0 &&
              (payFor === s.id ? (
                <div className="flex gap-2">
                  <Input
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(fmtNum(parseMoney(e.target.value)))}
                    placeholder="Số tiền trả"
                    className="flex-1"
                    aria-label="Số tiền trả"
                  />
                  <Button onClick={() => pay(s)}>Ghi trả</Button>
                </div>
              ) : (
                <button
                  type="button"
                  className="min-h-9 self-start text-sm font-semibold text-accent"
                  onClick={() => {
                    setPayFor(s.id);
                    setAmount(fmtNum(s.debt));
                  }}
                >
                  Trả nợ
                </button>
              ))}
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-2.5">
        <h2 className="text-base font-bold">Thêm nhà cung cấp</h2>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên" aria-label="Tên nhà cung cấp" />
        <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Số điện thoại" aria-label="Số điện thoại" />
        <Button variant="outline" onClick={add}>
          Thêm
        </Button>
      </Card>
    </main>
  );
}
