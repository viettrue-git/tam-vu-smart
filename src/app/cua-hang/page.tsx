"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtMoney, normalize } from "@/lib/format";
import type { PublicCatalog, PublicProduct } from "@/lib/types";
import { IconBack, IconCart, IconCheck, IconPhone, IconPin, IconPot, IconSearch, IconX } from "@/components/icons";

/**
 * Trang cửa hàng công khai cho khách vãng lai (không cần đăng nhập).
 * Dữ liệu lấy qua hàm public_catalog(): chỉ giá bán và thông tin an toàn,
 * không bao giờ có giá nhập hay dữ liệu nội bộ.
 * Khách thêm/bớt món vào giỏ rồi hoàn tất đơn; giá và tổng tiền do máy
 * chủ tính lại trong create_online_order, không tin trình duyệt.
 */

type Cart = Record<number, number>;
type View = "shop" | "cart" | "success";
type OrderResult = { id: number; code: string; total: number };

const CART_KEY = "tamvu-cart-v1";

function Stepper({
  qty,
  max,
  onChange,
  small,
}: {
  qty: number;
  max: number;
  onChange: (qty: number) => void;
  small?: boolean;
}) {
  const btn = small ? "h-9 w-9 text-lg" : "h-11 w-11 text-xl";
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Bớt một"
        onClick={() => onChange(Math.max(0, qty - 1))}
        className={`${btn} flex items-center justify-center rounded-[10px] border border-line-strong bg-surface font-extrabold text-text-2 disabled:opacity-40`}
        disabled={qty <= 0}
      >
        −
      </button>
      <span className={`${small ? "min-w-7" : "min-w-9"} text-center font-extrabold`}>{qty}</span>
      <button
        type="button"
        aria-label="Thêm một"
        onClick={() => onChange(Math.min(max, qty + 1))}
        className={`${btn} flex items-center justify-center rounded-[10px] bg-sky font-extrabold text-sky-ink disabled:opacity-40`}
        disabled={qty >= max}
      >
        +
      </button>
    </div>
  );
}

export default function StorePage() {
  const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "all">("all");
  const [detail, setDetail] = useState<PublicProduct | null>(null);
  const [view, setView] = useState<View>("shop");
  const [cart, setCart] = useState<Cart>({});
  const [cartReady, setCartReady] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "", website: "" });
  const [payment, setPayment] = useState<"cod" | "transfer">("cod");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderResult | null>(null);
  const idempotencyKey = useRef<string>("");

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

  // Giỏ hàng giữ lại trên cùng điện thoại khi đóng/mở lại trang.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) setCart(JSON.parse(raw) as Cart);
    } catch {
      // Giỏ hỏng thì bắt đầu lại từ giỏ trống.
    }
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  const store = catalog?.store ?? { name: "Tâm Vũ Smart", phone: "", address: "" };
  const products = useMemo(() => catalog?.products ?? [], [catalog]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Bỏ món không còn bán online và kẹp số lượng theo tồn kho hiện tại.
  useEffect(() => {
    if (!catalog) return;
    setCart((prev) => {
      let changed = false;
      const next: Cart = {};
      for (const [id, qty] of Object.entries(prev)) {
        const p = byId.get(Number(id));
        if (!p || qty <= 0) {
          changed = true;
          continue;
        }
        const clamped = Math.min(qty, p.max_qty);
        if (clamped !== qty) changed = true;
        if (clamped > 0) next[p.id] = clamped;
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [catalog, byId]);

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

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ product: byId.get(Number(id)), qty }))
        .filter((x): x is { product: PublicProduct; qty: number } => !!x.product && x.qty > 0),
    [cart, byId]
  );
  const cartQty = cartItems.reduce((sum, x) => sum + x.qty, 0);
  const cartTotal = cartItems.reduce((sum, x) => sum + x.qty * x.product.price, 0);

  const setQty = (p: PublicProduct, qty: number) => {
    setCart((prev) => {
      const next = { ...prev };
      const clamped = Math.max(0, Math.min(p.max_qty, qty));
      if (clamped === 0) delete next[p.id];
      else next[p.id] = clamped;
      return next;
    });
  };

  const submitOrder = async () => {
    setSubmitError(null);
    if (cartItems.length === 0) return setSubmitError("Giỏ hàng đang trống, bạn chọn sản phẩm trước nhé.");
    if (form.name.trim().length < 2) return setSubmitError("Bạn nhập họ tên giúp shop nhé.");
    if (!/^0\d{9}$/.test(form.phone.replace(/[\s.]/g, "")))
      return setSubmitError("Số điện thoại chưa đúng (10 số, bắt đầu bằng 0), bạn kiểm tra lại nhé.");
    if (form.address.trim().length < 8)
      return setSubmitError("Bạn nhập địa chỉ nhận hàng đầy đủ giúp shop nhé.");

    if (!idempotencyKey.current) {
      idempotencyKey.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabaseBrowser().rpc("create_online_order", {
        p_items: cartItems.map((x) => ({ product_id: x.product.id, qty: x.qty })),
        p_customer_name: form.name.trim(),
        p_phone: form.phone.trim(),
        p_address: form.address.trim(),
        p_note: form.note.trim(),
        p_payment_method: payment,
        p_idempotency_key: idempotencyKey.current,
        p_website: form.website,
      });
      if (error) throw error;
      setResult(data as OrderResult);
      setCart({});
      idempotencyKey.current = "";
      setView("success");
      window.scrollTo({ top: 0 });
    } catch (e) {
      const m = errMsg(e);
      setSubmitError(
        m.includes("create_online_order") || m.includes("online_orders")
          ? "Cửa hàng đang được cập nhật tính năng đặt hàng, bạn gọi trực tiếp cho shop giúp nhé."
          : m
      );
    } finally {
      setSubmitting(false);
    }
  };

  const chip = (active: boolean) =>
    `h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
      active
        ? "border border-accent bg-sky text-sky-ink"
        : "border border-line-strong bg-surface text-text-2"
    }`;

  const inputCls =
    "h-12 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-base text-text placeholder:text-muted/80";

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

      {view === "shop" && (
        <>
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

          <main className={`px-4 pt-3 ${cartQty > 0 ? "pb-28" : "pb-10"}`}>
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
                    {list.map((p) => {
                      const qty = cart[p.id] ?? 0;
                      return (
                        <div
                          key={p.id}
                          className={`flex flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.05)] ${
                            qty > 0 ? "border-2 border-accent" : "border border-line"
                          }`}
                        >
                          <button type="button" onClick={() => setDetail(p)} className="flex flex-col text-left">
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
                              {qty > 0 && (
                                <span className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-accent px-1.5 text-sm font-extrabold text-white">
                                  {qty}
                                </span>
                              )}
                            </span>
                            <span className="flex flex-col gap-1 p-2.5 pb-1.5">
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
                          <div className="mt-auto p-2.5 pt-1">
                            {qty === 0 ? (
                              <button
                                type="button"
                                disabled={!p.in_stock}
                                onClick={() => setQty(p, 1)}
                                className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[12px] bg-sky text-[15px] font-bold text-sky-ink disabled:opacity-45"
                              >
                                <IconCart size={18} /> Thêm vào giỏ
                              </button>
                            ) : (
                              <div className="flex items-center justify-between">
                                <Stepper small qty={qty} max={p.max_qty} onChange={(n) => setQty(p, n)} />
                                <span className="text-sm font-extrabold text-accent">{fmtMoney(qty * p.price)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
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

          {/* Thanh giỏ hàng cố định */}
          {cartQty > 0 && (
            <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-3xl -translate-x-1/2 px-4 pb-[calc(12px+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setView("cart");
                  window.scrollTo({ top: 0 });
                }}
                className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-accent px-4 text-white shadow-lg"
              >
                <span className="flex items-center gap-2 font-bold">
                  <IconCart size={22} /> Giỏ hàng · {cartQty} món
                </span>
                <span className="text-lg font-extrabold">{fmtMoney(cartTotal)}</span>
              </button>
            </div>
          )}
        </>
      )}

      {view === "cart" && (
        <main className="px-4 pb-10 pt-3">
          <button
            type="button"
            onClick={() => setView("shop")}
            className="mb-3 flex min-h-11 items-center gap-1 font-semibold text-accent-dark"
          >
            <IconBack size={20} /> Tiếp tục chọn hàng
          </button>
          <h2 className="text-[22px] font-extrabold">Giỏ hàng của bạn</h2>

          {cartItems.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
              <IconCart size={44} className="text-muted" />
              <p className="font-semibold">Giỏ hàng đang trống</p>
              <button
                type="button"
                onClick={() => setView("shop")}
                className="flex min-h-12 items-center rounded-[14px] bg-sky px-5 font-bold text-sky-ink"
              >
                Xem sản phẩm
              </button>
            </div>
          ) : (
            <>
              <div className="mt-3 flex flex-col gap-2.5">
                {cartItems.map(({ product: p, qty }) => (
                  <div key={p.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3">
                    <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft text-accent">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <IconPot size={36} />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.name}</span>
                      <span className="text-sm text-muted">
                        {fmtMoney(p.price)} / {p.unit}
                      </span>
                      <div className="mt-auto flex items-center justify-between">
                        <Stepper small qty={qty} max={p.max_qty} onChange={(n) => setQty(p, n)} />
                        <span className="font-extrabold text-accent">{fmtMoney(qty * p.price)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="text-text-2">Tổng tiền hàng</span>
                  <span className="text-xl font-extrabold text-accent">{fmtMoney(cartTotal)}</span>
                </div>
                <p className="mt-1.5 text-sm text-muted">
                  Phí giao hàng (nếu có) shop sẽ báo khi gọi xác nhận đơn. Bạn trả khi nhận hàng
                  hoặc chuyển khoản sau khi shop xác nhận.
                </p>
              </div>

              <form
                className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-line bg-surface p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitOrder();
                }}
              >
                <h3 className="text-lg font-extrabold">Thông tin nhận hàng</h3>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-text-2">Họ tên *</span>
                  <input
                    className={inputCls}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="VD: Nguyễn Văn A"
                    autoComplete="name"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-text-2">Số điện thoại *</span>
                  <input
                    className={inputCls}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="VD: 0912345678"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-text-2">Địa chỉ nhận hàng *</span>
                  <input
                    className={inputCls}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Số nhà, đường, xã/phường, huyện/quận…"
                    autoComplete="street-address"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-text-2">Ghi chú</span>
                  <input
                    className={inputCls}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    placeholder="VD: giao buổi tối, gọi trước khi đến…"
                  />
                </label>
                {/* Trường bẫy bot: khách thật không nhìn thấy */}
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-text-2">Thanh toán</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: "cod", label: "Trả khi nhận hàng" },
                        { value: "transfer", label: "Chuyển khoản" },
                      ] as const
                    ).map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        aria-pressed={payment === o.value}
                        onClick={() => setPayment(o.value)}
                        className={`min-h-12 rounded-[12px] px-2 text-[15px] ${
                          payment === o.value
                            ? "border-2 border-accent bg-accent-soft font-bold text-accent-dark"
                            : "border border-line-strong bg-surface font-semibold text-text-2"
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                {submitError && (
                  <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-[15px] font-semibold text-danger">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-extrabold text-white disabled:opacity-55"
                >
                  {submitting ? "Đang gửi đơn…" : `Hoàn tất đơn hàng · ${fmtMoney(cartTotal)}`}
                </button>
                <p className="text-center text-sm text-muted">
                  Bấm hoàn tất là shop nhận được phiếu đặt hàng và sẽ gọi lại xác nhận với bạn.
                </p>
              </form>
            </>
          )}
        </main>
      )}

      {view === "success" && result && (
        <main className="px-4 pb-10 pt-6">
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-surface px-5 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent-dark">
              <IconCheck size={36} />
            </span>
            <h2 className="text-[24px] font-extrabold">Đặt hàng thành công!</h2>
            <p className="text-[15px] text-text-2">
              Mã đơn của bạn là <strong className="text-accent-dark">{result.code}</strong>, tổng tiền
              hàng <strong>{fmtMoney(result.total)}</strong>.
            </p>
            <p className="text-[15px] text-text-2">
              Shop sẽ gọi lại số điện thoại bạn đã để để xác nhận đơn và báo phí giao hàng (nếu có)
              trước khi giao. Bạn giữ máy giúp shop nhé.
            </p>
            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/\s/g, "")}`}
                className="flex min-h-12 items-center gap-2 rounded-[14px] border border-line-strong px-5 font-bold text-accent-dark"
              >
                <IconPhone size={18} /> Gọi shop: {store.phone}
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setView("shop");
                load();
              }}
              className="flex min-h-12 items-center rounded-[14px] bg-sky px-6 font-bold text-sky-ink"
            >
              Tiếp tục mua sắm
            </button>
          </div>
        </main>
      )}

      {/* Chi tiết sản phẩm */}
      {detail && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 sm:items-center" role="dialog" aria-modal="true" aria-label={detail.name}>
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

            {detail.in_stock ? (
              <div className="mt-4 flex items-center gap-3">
                <Stepper
                  qty={cart[detail.id] ?? 0}
                  max={detail.max_qty}
                  onChange={(n) => setQty(detail, n)}
                />
                <button
                  type="button"
                  onClick={() => {
                    if ((cart[detail.id] ?? 0) === 0) setQty(detail, 1);
                    setDetail(null);
                    setView("cart");
                    window.scrollTo({ top: 0 });
                  }}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-accent text-base font-extrabold text-white"
                >
                  <IconCart size={20} /> Mua hàng
                </button>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-danger-soft px-3.5 py-3 text-center font-semibold text-danger">
                Sản phẩm đang hết hàng, bạn quay lại sau hoặc gọi shop để hỏi nhé.
              </p>
            )}
            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/\s/g, "")}`}
                className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-line-strong text-base font-bold text-accent-dark"
              >
                <IconPhone size={20} /> Gọi shop tư vấn
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
