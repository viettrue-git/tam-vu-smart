"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { IconBoxes, IconCart, IconChart, IconImport, IconSearch, IconWallet } from "./icons";
import { useProfile } from "./ProfileProvider";
import { cx } from "./ui";

const TABS = [
  { href: "/tra-cuu", label: "Tra cứu", Icon: IconSearch, owner: false, match: ["/tra-cuu", "/san-pham"] },
  { href: "/ban-hang", label: "Bán hàng", Icon: IconCart, owner: false, match: ["/ban-hang"] },
  { href: "/nhap-hang", label: "Nhập hàng", Icon: IconImport, owner: true, match: ["/nhap-hang"] },
  { href: "/ton-kho", label: "Tồn kho", Icon: IconBoxes, owner: false, match: ["/ton-kho"] },
  { href: "/chi-phi", label: "Chi phí", Icon: IconWallet, owner: true, match: ["/chi-phi"] },
  { href: "/bao-cao", label: "Báo cáo", Icon: IconChart, owner: true, match: ["/bao-cao"] },
];

export function BottomNav() {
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
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-md -translate-x-1/2 border-t border-line bg-surface px-1 pt-1 pb-[calc(8px+env(safe-area-inset-bottom))]"
    >
      {TABS.filter((t) => isOwner || !t.owner).map(({ href, label, Icon, match }) => {
        const on = match.some((m) => pathname.startsWith(m));
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cx(
              "relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px]",
              on ? "font-bold text-accent" : "font-medium text-muted"
            )}
          >
            <Icon />
            {label}
            {href === "/ban-hang" && newOrders > 0 && (
              <span className="absolute right-1/2 top-0 flex h-5 min-w-5 translate-x-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-extrabold text-white">
                {newOrders}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
