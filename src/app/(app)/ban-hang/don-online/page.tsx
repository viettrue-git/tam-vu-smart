"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtDateTime, fmtMoney } from "@/lib/format";
import {
  ONLINE_ORDER_STATUS_LABEL,
  type OnlineOrder,
  type OnlineOrderStatus,
} from "@/lib/types";
import { useProfile } from "@/components/ProfileProvider";
import { SalesTabs } from "@/components/SalesTabs";
import { Button, Card, Empty, Loading, Notice, PageHeader, cx } from "@/components/ui";
import { IconPhone } from "@/components/icons";

const FILTERS: { value: OnlineOrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "new", label: "Mới" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "shipping", label: "Đang giao" },
  { value: "done", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã huỷ" },
];

const STATUS_STYLE: Record<OnlineOrderStatus, string> = {
  new: "bg-danger-soft text-danger",
  confirmed: "bg-sky text-sky-ink",
  shipping: "bg-sky text-sky-ink",
  done: "bg-accent-soft text-accent-dark",
  cancelled: "bg-chip text-muted",
};

/**
 * Hộp thư đơn online cho Chủ (story 3). Khách đặt đơn chưa trừ kho;
 * Chủ bấm Xác nhận mới trừ kho + ghi doanh thu qua confirm_online_order.
 */
export default function DonOnlinePage() {
  const profile = useProfile();
  const [orders, setOrders] = useState<OnlineOrder[] | null>(null);
  const [filter, setFilter] = useState<OnlineOrderStatus | "all">("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile.isOwner) return;
    const { data, error } = await supabaseBrowser()
      .from("online_orders")
      .select("*, items:online_order_items(*)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      setError(
        error.message.includes("online_orders")
          ? "Chưa có bảng đơn online. Chủ chạy file 0007_online_orders.sql trong Supabase SQL Editor rồi tải lại trang nhé."
          : errMsg(error)
      );
      setOrders([]);
    } else {
      setError(null);
      setOrders((data as OnlineOrder[]) ?? []);
    }
  }, [profile.isOwner]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders?.length ?? 0 };
    for (const o of orders ?? []) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);

  const list = useMemo(
    () => (orders ?? []).filter((o) => filter === "all" || o.status === filter),
    [orders, filter]
  );

  const act = async (order: OnlineOrder, fn: string, args: Record<string, unknown>, doneMsg: string) => {
    setBusyId(order.id);
    setMsg(null);
    setError(null);
    try {
      const { error } = await supabaseBrowser().rpc(fn, args);
      if (error) throw error;
      setMsg(doneMsg);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  if (!profile.isOwner) {
    return (
      <>
        <PageHeader title="Đơn online" />
        <main className="px-4 pb-6 pt-3">
          <Empty>Chỉ chủ cửa hàng xem được đơn online. Tài khoản nhân viên không xem mục này.</Empty>
        </main>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Bán hàng" />
      <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
        <SalesTabs />

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={cx(
                "h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold",
                filter === f.value
                  ? "border border-accent bg-sky text-sky-ink"
                  : "border border-line-strong bg-surface text-text-2"
              )}
            >
              {f.label}
              {counts[f.value] ? ` (${counts[f.value]})` : ""}
            </button>
          ))}
        </div>

        {msg && <Notice kind="success">{msg}</Notice>}
        {error && <Notice kind="error">{error}</Notice>}

        {orders === null ? (
          <Loading />
        ) : list.length === 0 ? (
          <Empty>
            {filter === "all" ? "Chưa có đơn online nào." : "Không có đơn ở trạng thái này."}{" "}
            Khách đặt hàng trên trang cửa hàng, phiếu đặt hàng sẽ hiện ở đây.
          </Empty>
        ) : (
          list.map((o) => {
            const open = openId === o.id;
            const busy = busyId === o.id;
            return (
              <Card key={o.id} className={cx("flex flex-col gap-2", o.status === "new" && "border-danger/50")}>
                <button
                  type="button"
                  className="flex flex-col gap-1 text-left"
                  onClick={() => setOpenId(open ? null : o.id)}
                  aria-expanded={open}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-extrabold">
                      {o.code} · {o.customer_name}
                    </span>
                    <span className={cx("rounded-full px-2.5 py-1 text-xs font-bold", STATUS_STYLE[o.status])}>
                      {ONLINE_ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-2 text-sm text-muted">
                    <span>
                      {fmtDateTime(o.created_at)} · {o.phone}
                    </span>
                    <span className="text-base font-extrabold text-accent">{fmtMoney(o.total)}</span>
                  </span>
                  <span className="line-clamp-1 text-sm text-text-2">
                    {(o.items ?? []).map((i) => `${i.qty} × ${i.product_name}`).join(" · ")}
                  </span>
                </button>

                {open && (
                  <div className="flex flex-col gap-2 border-t border-chip pt-2.5">
                    {(o.items ?? []).map((i) => (
                      <div key={i.id} className="flex justify-between gap-3 text-[15px]">
                        <span>
                          {i.qty} × {i.product_name}
                          <span className="text-muted"> ({fmtMoney(i.unit_price)}/{i.unit})</span>
                        </span>
                        <span className="font-semibold">{fmtMoney(i.qty * i.unit_price)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-chip pt-2 font-extrabold">
                      <span>Tổng tiền hàng</span>
                      <span className="text-accent">{fmtMoney(o.total)}</span>
                    </div>
                    <p className="text-[15px] text-text-2">
                      <span className="font-semibold">Giao tới:</span> {o.address}
                    </p>
                    <p className="text-[15px] text-text-2">
                      <span className="font-semibold">Thanh toán:</span>{" "}
                      {o.payment_method === "transfer" ? "Chuyển khoản" : "Trả khi nhận hàng"}
                      {o.note && (
                        <>
                          {" · "}
                          <span className="font-semibold">Ghi chú:</span> {o.note}
                        </>
                      )}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${o.phone}`}
                        className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] border border-line-strong font-bold text-accent-dark"
                      >
                        <IconPhone size={18} /> Gọi khách
                      </a>
                      {o.sale_id && (
                        <Link
                          href={`/in/hoa-don/${o.sale_id}`}
                          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] border border-line-strong font-bold text-text-2"
                        >
                          In hóa đơn
                        </Link>
                      )}
                    </div>

                    {o.status === "new" && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1"
                          disabled={busy}
                          onClick={() =>
                            act(o, "confirm_online_order", { p_order_id: o.id },
                              `Đã xác nhận đơn ${o.code}: đã trừ kho và ghi doanh thu.`)
                          }
                        >
                          {busy ? "Đang xác nhận…" : "Xác nhận đơn"}
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => {
                            if (confirm(`Huỷ đơn ${o.code}?`))
                              act(o, "cancel_online_order", { p_order_id: o.id }, `Đã huỷ đơn ${o.code}.`);
                          }}
                        >
                          Huỷ
                        </Button>
                      </div>
                    )}
                    {o.status === "confirmed" && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1"
                          disabled={busy}
                          onClick={() =>
                            act(o, "set_online_order_status", { p_order_id: o.id, p_status: "shipping" },
                              `Đơn ${o.code} đang giao.`)
                          }
                        >
                          Bắt đầu giao
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => {
                            if (confirm(`Huỷ đơn ${o.code}? Hàng sẽ được hoàn lại kho.`))
                              act(o, "cancel_online_order", { p_order_id: o.id },
                                `Đã huỷ đơn ${o.code} và hoàn kho.`);
                          }}
                        >
                          Huỷ
                        </Button>
                      </div>
                    )}
                    {o.status === "shipping" && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1"
                          disabled={busy}
                          onClick={() =>
                            act(o, "set_online_order_status", { p_order_id: o.id, p_status: "done" },
                              `Đơn ${o.code} đã hoàn thành.`)
                          }
                        >
                          Đã giao xong
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => {
                            if (confirm(`Huỷ đơn ${o.code}? Hàng sẽ được hoàn lại kho.`))
                              act(o, "cancel_online_order", { p_order_id: o.id },
                                `Đã huỷ đơn ${o.code} và hoàn kho.`);
                          }}
                        >
                          Huỷ
                        </Button>
                      </div>
                    )}
                    {o.status === "cancelled" && (
                      <div className="flex gap-2">
                        <Button
                          variant="danger"
                          className="flex-1"
                          disabled={busy}
                          onClick={() => {
                            if (
                              confirm(
                                `Xoá hẳn đơn ${o.code}? Đơn đã huỷ sẽ biến mất khỏi danh sách và không khôi phục được.`
                              )
                            )
                              act(o, "delete_online_order", { p_order_id: o.id },
                                `Đã xoá đơn ${o.code}.`);
                          }}
                        >
                          {busy ? "Đang xoá…" : "Xoá đơn"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </main>
    </>
  );
}
