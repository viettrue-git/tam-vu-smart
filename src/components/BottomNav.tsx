"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
              "flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px]",
              on ? "font-bold text-accent" : "font-medium text-muted"
            )}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
