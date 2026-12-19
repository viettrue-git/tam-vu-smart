"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtMoney, normalize } from "@/lib/format";
import type { PublicCatalog, PublicProduct } from "@/lib/types";
import { IconPhone, IconPin, IconPot, IconSearch, IconX } from "@/components/icons";

/**
 * Trang cửa hàng công khai cho khách vãng lai (không cần đăng nhập).
 * Dữ liệu lấy qua hàm public_catalog(): chỉ giá bán và thông tin an toàn,
 * không bao giờ có giá nhập hay dữ liệu nội bộ.
 * Story 1: xem/tìm sản phẩm. Giỏ hàng và đặt hàng ở story 2.
 */
export default function StorePage() {
  const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "all">("all");
  const [detail, setDetail] = useState<PublicProduct | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabaseBrowser().rpc("public_catalog");
    if (error) {
      setError(
        error.message.includes("public_catalog")
          ? "Cửa hàng đang được cập nhật, bạn quay lại sau ít phút nhé."
          : "Chưa tải được sản phẩm, bạn kiểm tra mạng rồi thử lại nhé."
      );
    } else {
      setCatalog(data as PublicCatalog);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const store = catalog?.store ?? { name: "Tâm Vũ Smart", phone: "", address: "" };
  const products = useMemo(() => catalog?.products ?? [], [catalog]);
  const list = useMemo(() => {
    const needle = normalize(q);
    return products.filter((p) => {
      if (cat !== "all" && p.category_id !== cat) return false;
      if (!needle) return true;
      const hay = normalize(
        [p.name, p.brand, p.category_name, ...p.specs.map((s) => `${s.k} ${s.v}`)].join(" ")
      );
      return needle.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [products, q, cat]);

  const chip = (active: boolean) =>
    `h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
      active
        ? "border border-accent bg-sky text-sky-ink"
        : "border border-line-strong bg-surface text-text-2"
    }`;

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl bg-bg">
      {/* Đầu trang cửa hàng */}
      <header className="bg-gradient-to-b from-sky to-accent-soft px-4 pb-5 pt-6">
        <p className="text-[13px] font-bold uppercase tracking-wide text-accent-dark">
          Cửa hàng đồ gia dụng
        </p>
        <h1 className="mt-1 text-[28px] font-extrabold leading-tight text-sky-ink">{store.name}</h1>
        <p className="mt-1 text-[15px] text-text-2">
          Xem hàng, chọn món tại nhà — shop gọi xác nhận và giao tận nơi.
        </p>
        {(store.address || store.phone) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-text-2">
            {store.address && (
              <span className="flex items-center gap-1.5">
                <IconPin size={16} className="text-accent-dark" /> {store.address}
              </span>
            )}
            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/\s/g, "")}`}
                className="flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 font-bold text-accent-dark shadow-sm"
              >
                <IconPhone size={16} /> Gọi shop: {store.phone}
              </a>
            )}
          </div>
        )}
      </header>

      {/* Tìm kiếm + danh mục */}
      <div className="sticky top-0 z-20 border-b border-line bg-surface/95 px-4 pb-3 pt-3 backdrop-blur">
        <label className="flex h-12 items-center gap-2 rounded-[14px] border border-line-strong bg-[#F9FAFB] px-3">
          <IconSearch size={20} className="text-muted" />
          <span className="sr-only">Tìm sản phẩm</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm sản phẩm… (gõ không dấu cũng được)"
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
          {q && (
            <button type="button" aria-label="Xoá tìm kiếm" onClick={() => setQ("")} className="text-muted">
              <IconX size={18} />
            </button>
          )}
        </label>
        {(catalog?.categories.length ?? 0) > 0 && (
          <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4">
            <button type="button" className={chip(cat === "all")} onClick={() => setCat("all")}>
              Tất cả
            </button>
            {catalog!.categories.map((c) => (
              <button key={c.id} type="button" className={chip(cat === c.id)} onClick={() => setCat(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <main className="px-4 pb-10 pt-3">
        {loading && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label="Đang tải sản phẩm">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="h-28 bg-chip" />
                <div className="flex flex-col gap-2 p-2.5">
                  <div className="h-4 rounded bg-chip" />
                  <div className="h-4 w-2/3 rounded bg-chip" />
                  <div className="h-5 w-1/2 rounded bg-chip" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
            <IconPot size={48} className="text-accent" />
            <p className="text-[15px] text-text-2">{error}</p>
            <button
              type="button"
              onClick={load}
              className="flex min-h-12 items-center rounded-[14px] bg-sky px-5 font-bold text-sky-ink"
            >
              Thử lại
            </button>
            {store.phone && (
              <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="font-semibold text-accent-dark">
                Hoặc gọi shop: {store.phone}
              </a>
            )}
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="mb-2.5 text-sm text-muted">
              {list.length} sản phẩm{q || cat !== "all" ? " phù hợp" : ""}
            </p>
            {list.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
                <IconSearch size={40} className="text-muted" />
                <p className="font-semibold">Chưa tìm thấy sản phẩm phù hợp</p>
                <p className="text-sm text-muted">
                  Bạn thử từ khoá ngắn hơn, hoặc gọi shop để được tư vấn món tương tự.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {list.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDetail(p)}
                    className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-[0_1px_2px_rgba(16,24,40,0.05)]"
                  >
                    <span className="relative flex h-32 w-full items-center justify-center overflow-hidden bg-accent-soft text-accent sm:h-36">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <IconPot size={56} />
                      )}
                      {!p.in_stock && (
                        <span className="absolute left-2 top-2 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
                          Hết hàng
                        </span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col gap-1 p-2.5">
                      {(p.brand || p.category_name) && (
                        <span className="truncate text-xs font-semibold uppercase tracking-wide text-muted">
                          {[p.brand, p.category_name].filter(Boolean).join(" · ")}
                        </span>
                      )}
                      <span className="line-clamp-2 min-h-[2.6em] text-sm font-semibold leading-[1.3]">{p.name}</span>
                      <span className="text-[17px] font-extrabold text-accent">
                        {fmtMoney(p.price)}
                        <span className="text-[13px] font-semibold text-muted"> / {p.unit}</span>
                      </span>
                      <span className={`text-xs font-semibold ${p.in_stock ? "text-accent-dark" : "text-danger"}`}>
                        {p.in_stock ? (p.max_qty <= 3 ? `Sắp hết · còn ${p.max_qty}` : "Còn hàng") : "Hết hàng"}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <footer className="mt-8 rounded-2xl border border-line bg-surface p-4 text-center text-sm text-text-2">
          <p className="font-bold text-text">{store.name}</p>
          {store.address && <p className="mt-1">{store.address}</p>}
          {store.phone && (
            <p className="mt-1">
              Điện thoại:{" "}
              <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="font-bold text-accent-dark">
                {store.phone}
              </a>
            </p>
          )}
          <p className="mt-2 text-muted">
            Giá hiển thị là giá bán tại shop. Khi đặt hàng, shop sẽ gọi xác nhận trước khi giao.
          </p>
        </footer>
      </main>

      {/* Chi tiết sản phẩm */}
      {detail && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 sm:items-center" role="dialog" aria-modal="true" aria-label={detail.name}>
          <button type="button" aria-label="Đóng" className="absolute inset-0" onClick={() => setDetail(null)} />
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-4 pb-6 sm:rounded-3xl">
            <button
              type="button"
              aria-label="Đóng chi tiết"
              onClick={() => setDetail(null)}
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-text-2 shadow"
            >
              <IconX size={20} />
            </button>
            <div className="flex h-60 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft text-accent">
              {detail.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.image_url} alt={detail.name} className="h-full w-full object-cover" />
              ) : (
                <IconPot size={80} />
              )}
            </div>
            {(detail.brand || detail.category_name) && (
              <p className="mt-3 text-[13px] font-semibold uppercase tracking-wide text-muted">
                {[detail.brand, detail.category_name].filter(Boolean).join(" · ")}
              </p>
            )}
            <h2 className="mt-1 text-[22px] font-bold leading-snug">{detail.name}</h2>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-3xl font-extrabold text-accent">
                {fmtMoney(detail.price)}
                <span className="text-base font-semibold text-muted"> / {detail.unit}</span>
              </span>
              <span
                className={`rounded-full px-3 py-1 text-sm font-bold ${
                  detail.in_stock ? "bg-accent-soft text-accent-dark" : "bg-danger-soft text-danger"
                }`}
              >
                {detail.in_stock ? "Còn hàng" : "Hết hàng"}
              </span>
            </div>

            <div className="mt-4 rounded-2xl border border-line p-3.5">
              <h3 className="mb-1 text-base font-bold">Thông số</h3>
              {[
                ...detail.specs.filter((s) => s.k.trim() && s.v.trim()),
                { k: "Đơn vị", v: detail.unit },
                { k: "Bảo hành", v: detail.warranty || "—" },
              ].map((s, i) => (
                <div key={i} className="flex justify-between gap-4 border-b border-chip py-2.5 text-[15px] last:border-0">
                  <span className="text-muted">{s.k}</span>
                  <span className="text-right font-semibold">{s.v}</span>
                </div>
              ))}
            </div>

            {store.phone ? (
              <a
                href={`tel:${store.phone.replace(/\s/g, "")}`}
                className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-sky text-base font-bold text-sky-ink"
              >
                <IconPhone size={20} /> Gọi shop để đặt món này
              </a>
            ) : (
              <p className="mt-4 text-center text-sm text-muted">
                Tính năng đặt hàng trực tuyến sắp mở, bạn liên hệ shop để đặt món này nhé.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
