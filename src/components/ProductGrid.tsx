"use client";

import { fmtMoney } from "@/lib/format";
import { stockState, type Product } from "@/lib/types";
import { useState } from "react";
import { cx } from "./ui";

/** Chip danh mục cuộn ngang. */
export function CategoryChips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <nav aria-label="Danh mục" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-9 shrink-0 rounded-full px-3.5 text-sm",
              on ? "border-2 border-accent bg-accent-soft font-bold text-accent-dark" : "border border-line-strong bg-surface font-semibold text-text-2"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </nav>
  );
}

/** Lưới thẻ sản phẩm: bấm thẻ để thêm 1, nút − để bớt. */
export function ProductGrid({
  products,
  qtyOf,
  onAdd,
  onSub,
  onSetQty,
}: {
  products: Product[];
  qtyOf: (id: number) => number;
  onAdd: (p: Product) => void;
  onSub: (p: Product) => void;
  /** Bấm huy hiệu số lượng để sửa thẳng; không truyền thì huy hiệu chỉ hiển thị. */
  onSetQty?: (p: Product, qty: number) => void;
}) {
  const [editing, setEditing] = useState<{ id: number; value: string } | null>(null);
  const commit = (p: Product) => {
    if (!editing || editing.id !== p.id) return;
    onSetQty?.(p, Math.floor(Number(editing.value)) || 0);
    setEditing(null);
  };
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {products.map((p) => {
        const qty = qtyOf(p.id);
        const st = stockState(p);
        const full = qty >= p.stock;
        return (
          <div
            key={p.id}
            className={cx(
              "relative flex flex-col overflow-hidden rounded-2xl bg-surface",
              qty > 0 ? "border-2 border-accent" : "border border-line",
              st === "out" && "opacity-55"
            )}
          >
            <button
              type="button"
              onClick={() => onAdd(p)}
              disabled={st === "out" || full}
              aria-label={`Thêm ${p.name}`}
              className="flex flex-col text-left disabled:cursor-not-allowed"
            >
              <span className="flex h-24 w-full items-center justify-center overflow-hidden bg-accent-soft text-lg font-extrabold tracking-wide text-accent">
                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="truncate px-2">{p.code.toUpperCase()}</span>
                )}
              </span>
              <span className="flex flex-col gap-0.5 px-2.5 pb-2.5 pt-2">
                <span className="line-clamp-2 min-h-[2.6em] text-sm font-semibold leading-[1.3]">{p.name}</span>
                <span className="text-[15px] font-extrabold text-accent">{fmtMoney(p.price)}</span>
                <span
                  className={cx(
                    "text-xs font-semibold",
                    st === "out" ? "text-danger" : st === "low" ? "text-warn" : "text-muted"
                  )}
                >
                  {st === "out" ? "Hết hàng" : full ? `Đã chọn hết ${p.stock}` : st === "low" ? `Sắp hết · còn ${p.stock}` : `Còn ${p.stock}`}
                </span>
              </span>
            </button>
            {qty > 0 && (
              <>
                {editing?.id === p.id ? (
                  <input
                    autoFocus
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label={`Số lượng ${p.name}`}
                    value={editing.value}
                    onChange={(e) => setEditing({ id: p.id, value: e.target.value.replace(/[^0-9]/g, "") })}
                    onBlur={() => commit(p)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commit(p);
                      if (e.key === "Escape") setEditing(null);
                    }}
                    className="absolute right-2 top-2 h-9 w-16 rounded-full border-2 border-accent bg-surface px-1.5 text-center text-base font-extrabold outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    aria-label={`Sửa số lượng ${p.name}`}
                    onClick={() => onSetQty && setEditing({ id: p.id, value: String(qty) })}
                    className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-accent px-1.5 text-sm font-extrabold text-white"
                  >
                    {qty}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSub(p)}
                  aria-label={`Bớt một ${p.name}`}
                  className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-[10px] border border-line-strong bg-surface text-lg font-extrabold shadow-sm"
                >
                  −
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
