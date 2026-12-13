"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

const TABS = [
  { href: "/ban-hang", label: "Tại quầy" },
  { href: "/ban-hang/so-cuoi-ngay", label: "Sổ cuối ngày" },
  { href: "/ban-hang/lich-su", label: "Lịch sử" },
];

export function SalesTabs() {
  const pathname = usePathname();
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-chip p-1">
      {TABS.map((t) => {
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
