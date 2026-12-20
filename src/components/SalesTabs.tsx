"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useProfile } from "./ProfileProvider";
import { cx } from "./ui";

const TABS = [
  { href: "/ban-hang", label: "Tại quầy" },
  { href: "/ban-hang/so-cuoi-ngay", label: "Sổ cuối ngày" },
  { href: "/ban-hang/lich-su", label: "Lịch sử" },
];

export function SalesTabs() {
  const pathname = usePathname();
  const { isOwner } = useProfile();
  const [newOrders, setNewOrders] = useState(0);

  useEffect(() => {
    if (!isOwner) return;
    let alive = true;
    const load = async () => {
      const { count } = await supabaseBrowser()
        .from("online_orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "new");
      if (alive) setNewOrders(count ?? 0);
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [isOwner, pathname]);

  const tabs = isOwner
    ? [...TABS, { href: "/ban-hang/don-online", label: newOrders > 0 ? `Đơn online (${newOrders})` : "Đơn online" }]
    : TABS;
  return (
    <div className={cx("grid gap-1 rounded-xl bg-chip p-1", isOwner ? "grid-cols-4" : "grid-cols-3")}>
      {tabs.map((t) => {
        const on = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cx(
              "flex h-10 items-center justify-center rounded-[9px] text-sm",
              on ? "bg-surface font-bold text-text shadow-sm" : "font-semibold text-text-2"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
