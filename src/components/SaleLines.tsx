"use client";

import { fmtMoney, fmtNum, parseMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { IconX } from "./icons";
import { QtyStepper } from "./ui";

export type SaleLine = { product: Product; qty: number; price: number };

/** Danh sách dòng hàng trong đơn bán / sổ cuối ngày: chỉnh số lượng và giá thực bán. */
export function SaleLines({
  lines,
  onChange,
  numbered,
}: {
  lines: SaleLine[];
  onChange: (lines: SaleLine[]) => void;
  numbered?: boolean;
}) {
  const update = (i: number, patch: Partial<SaleLine>) => onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <>
      {lines.map((l, i) => {
        const discount = l.product.price - l.price;
        const over = l.qty > l.product.stock;
        return (
          <div key={l.product.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3">
            <div className="flex items-start gap-2">
              {numbered && (
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg bg-chip text-[13px] font-bold text-text-2">
                  {i + 1}
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{l.product.name}</span>
                <span className="text-[13px] text-muted">
                  Giá niêm yết {fmtMoney(l.product.price)} · còn {l.product.stock}
                </span>
              </div>
              <button
                type="button"
                aria-label="Xoá dòng"
                onClick={() => onChange(lines.filter((_, j) => j !== i))}
                className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center text-muted"
              >
                <IconX size={20} />
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <QtyStepper value={l.qty} onChange={(qty) => update(i, { qty })} max={l.product.stock} />
              <span className="text-[13px] text-muted">×</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Giá thực bán"
                value={fmtNum(l.price)}
                onChange={(e) => update(i, { price: parseMoney(e.target.value) })}
                className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong px-2.5 text-right text-base font-semibold"
              />
              <span className="text-sm text-muted">đ</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-warn">
                {discount > 0 ? `Đã giảm ${fmtMoney(discount)} / ${l.product.unit}` : ""}
              </span>
              <span className="text-base font-extrabold">{fmtMoney(l.qty * l.price)}</span>
            </div>
            {over && <span className="text-xs font-semibold text-danger">Vượt số lượng trong kho</span>}
          </div>
        );
      })}
    </>
  );
}

export const linesTotal = (lines: SaleLine[]) => lines.reduce((s, l) => s + l.qty * l.price, 0);
export const linesUnits = (lines: SaleLine[]) => lines.reduce((s, l) => s + l.qty, 0);

export function addLine(lines: SaleLine[], p: Product, qty = 1): SaleLine[] {
  const add = Math.max(1, Math.floor(qty) || 1);
  const ex = lines.find((l) => l.product.id === p.id);
  if (ex) return lines.map((l) => (l.product.id === p.id ? { ...l, qty: Math.min(l.qty + add, p.stock) } : l));
  return [...lines, { product: p, qty: Math.min(add, p.stock), price: p.price }];
}

/** Đặt thẳng số lượng một dòng (0 = bỏ khỏi giỏ), không vượt tồn kho. */
export function setLineQty(lines: SaleLine[], p: Product, qty: number): SaleLine[] {
  const next = Math.min(Math.max(0, Math.floor(qty) || 0), p.stock);
  if (next === 0) return lines.filter((l) => l.product.id !== p.id);
  const ex = lines.find((l) => l.product.id === p.id);
  if (ex) return lines.map((l) => (l.product.id === p.id ? { ...l, qty: next } : l));
  return [...lines, { product: p, qty: next, price: p.price }];
}

export const toRpcItems = (lines: SaleLine[]) =>
  lines.map((l) => ({ product_id: l.product.id, qty: l.qty, unit_price: l.price }));
