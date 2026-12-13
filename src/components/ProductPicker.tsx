"use client";

import { useCallback, useMemo, useState } from "react";
import { fmtMoney, normalize } from "@/lib/format";
import type { Product } from "@/lib/types";
import { IconSearch } from "./icons";
import { ScanButton } from "./ScanButton";

export function searchProducts(products: Product[], q: string) {
  const nq = normalize(q);
  if (!nq) return products;
  const exact = products.filter((p) => p.code.toLowerCase() === q.trim().toLowerCase());
  if (exact.length) return exact;
  const words = nq.split(/\s+/);
  return products.filter((p) => {
    const hay = normalize(`${p.name} ${p.brand} ${p.code} ${p.categories?.name ?? ""}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Ô tìm sản phẩm có danh sách gợi ý; bấm vào gợi ý để thêm. */
export function ProductPicker({
  products,
  onPick,
  placeholder = "Tìm sản phẩm để thêm (gõ không dấu)",
  actionLabel,
  showStock = true,
}: {
  products: Product[];
  onPick: (p: Product) => void;
  placeholder?: string;
  actionLabel?: (p: Product) => string;
  showStock?: boolean;
}) {
  const [q, setQ] = useState("");
  const results = useMemo(() => (q.trim() ? searchProducts(products, q).slice(0, 6) : []), [products, q]);

  const pick = (p: Product) => {
    onPick(p);
    setQ("");
  };

  const onScan = useCallback(
    (code: string) => {
      const found = products.find((p) => p.code.toLowerCase() === code.toLowerCase());
      if (found) {
        onPick(found);
        setQ("");
      } else setQ(code);
    },
    [products, onPick]
  );

  return (
    <div className="relative">
      <div className="flex gap-2">
        <label className="flex h-12 flex-1 items-center gap-2 rounded-[14px] border border-line-strong bg-[#F9FAFB] px-3">
          <IconSearch size={20} className="text-muted" />
          <span className="sr-only">Tìm sản phẩm</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
        </label>
        <ScanButton onResult={onScan} />
      </div>
      {q.trim() && (
        <div className="absolute inset-x-0 top-14 z-30 flex flex-col overflow-hidden rounded-[14px] border border-line-strong bg-surface shadow-xl">
          {results.length === 0 && <span className="px-3.5 py-4 text-sm text-muted">Không tìm thấy sản phẩm.</span>}
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pick(p)}
              disabled={showStock && p.stock <= 0}
              className="flex min-h-14 items-center justify-between gap-2.5 border-b border-chip px-3.5 py-2 text-left disabled:opacity-50"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{p.name}</span>
                <span className="text-xs text-muted">
                  {p.code} · {fmtMoney(p.price)}
                  {showStock && ` · ${p.stock > 0 ? `còn ${p.stock}` : "hết hàng"}`}
                </span>
              </span>
              <span className="shrink-0 rounded-lg bg-accent-soft px-2.5 py-1.5 text-[13px] font-bold text-accent-dark">
                {actionLabel ? actionLabel(p) : "Thêm"}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
