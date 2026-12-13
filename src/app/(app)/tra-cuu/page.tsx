"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { useCatalog } from "@/lib/useCatalog";
import { fmtMoney } from "@/lib/format";
import { useProfile } from "@/components/ProfileProvider";
import { searchProducts } from "@/components/ProductPicker";
import { ScanButton } from "@/components/ScanButton";
import { Empty, Loading, Notice, PageHeader, StockBadge, cx } from "@/components/ui";
import { IconPlus, IconPot, IconSearch } from "@/components/icons";

export default function TraCuuPage() {
  const { isOwner } = useProfile();
  const { products, categories, loading, error } = useCatalog();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "all">("all");
  const [inStock, setInStock] = useState(false);

  const list = useMemo(
    () =>
      searchProducts(products, q).filter(
        (p) => (cat === "all" || p.category_id === cat) && (!inStock || p.stock > 0)
      ),
    [products, q, cat, inStock]
  );

  const onScan = useCallback((code: string) => setQ(code), []);

  const chip = (active: boolean) =>
    cx(
      "h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold",
      active ? "border border-accent bg-sky text-sky-ink" : "border border-line-strong bg-surface text-text-2"
    );

  return (
    <>
      <PageHeader title="Tra cứu sản phẩm" kicker="Tâm Vũ Smart">
        <div className="flex gap-2">
          <label className="flex h-12 flex-1 items-center gap-2 rounded-[14px] border border-line-strong bg-[#F9FAFB] px-3">
            <IconSearch size={20} className="text-muted" />
            <span className="sr-only">Tìm sản phẩm</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tên, mã, thương hiệu… (gõ không dấu)"
              className="min-w-0 flex-1 bg-transparent text-base outline-none"
            />
          </label>
          <ScanButton onResult={onScan} />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <button type="button" className={chip(cat === "all")} onClick={() => setCat("all")}>
            Tất cả
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" className={chip(cat === c.id)} onClick={() => setCat(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      </PageHeader>

      <main className="flex flex-col gap-2.5 px-4 pb-24 pt-3">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>{list.length} sản phẩm</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={inStock}
              onClick={() => setInStock(!inStock)}
              className={cx(
                "h-9 rounded-[10px] px-3 text-[13px]",
                inStock ? "border border-accent bg-accent-soft font-bold text-accent-dark" : "border border-line-strong bg-surface font-semibold text-text-2"
              )}
            >
              Chỉ hàng còn
            </button>
            {isOwner && (
              <Link href="/san-pham/moi" className="flex h-9 items-center rounded-[10px] border border-accent bg-surface px-3 text-[13px] font-bold text-accent">
                + Thêm SP
              </Link>
            )}
          </div>
        </div>

        {error && <Notice kind="error">{error}</Notice>}
        {loading && <Loading />}
        {!loading && list.length === 0 && (
          <Empty>{products.length === 0 ? "Chưa có sản phẩm nào." : "Không tìm thấy sản phẩm phù hợp."}</Empty>
        )}

        {list.map((p) => (
          <Link key={p.id} href={`/san-pham/${p.id}`} className="flex gap-3 rounded-2xl border border-line bg-surface p-3">
            <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft text-accent">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <IconPot />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-[15px] font-semibold leading-snug">{p.name}</span>
              <span className="text-xs text-muted">
                {[p.brand, p.code].filter(Boolean).join(" · ")}
              </span>
              <span className="mt-0.5 flex items-center justify-between gap-2">
                <span className="text-[19px] font-extrabold text-accent">{fmtMoney(p.price)}</span>
                <StockBadge product={p} />
              </span>
              <span className="text-xs text-muted">
                {isOwner && `Nhập ${fmtMoney(p.cost)} · Lãi ${fmtMoney(p.price - (p.cost ?? 0))} · `}
                BH {p.warranty || "—"}
              </span>
            </span>
          </Link>
        ))}
      </main>

      <Link
        href="/ban-hang"
        aria-label="Bán nhanh"
        className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] right-[max(16px,calc(50%-208px))] z-30 flex h-14 w-14 items-center justify-center rounded-[18px] bg-sky text-sky-ink shadow-lg"
      >
        <IconPlus size={28} />
      </Link>
    </>
  );
}
