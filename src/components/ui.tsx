"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { IconBack, IconUser } from "./icons";
import { stockState, type Product } from "@/lib/types";
import { useProfile } from "./ProfileProvider";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Đầu trang ---------- */
export function PageHeader({
  title,
  kicker,
  back,
  right,
  children,
}: {
  title: string;
  kicker?: string;
  back?: string;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const profile = useProfile();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface px-4 pb-3 pt-4">
      <div className="flex items-center gap-2">
        {back && (
          <Link href={back} aria-label="Quay lại" className="-ml-2 flex h-11 w-11 items-center justify-center text-text">
            <IconBack />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          {kicker && <p className="text-[13px] font-semibold text-accent">{kicker}</p>}
          <h1 className={cx("truncate font-extrabold", back ? "text-lg" : "text-[22px]")}>{title}</h1>
        </div>
        {right}
        {!back && (
          <Link
            href="/cai-dat"
            aria-label="Tài khoản và cài đặt"
            className="flex h-11 items-center gap-1.5 rounded-full bg-chip px-3 text-xs font-semibold text-text-2"
          >
            <IconUser size={16} />
            {profile.isOwner ? "Chủ" : "Nhân viên"}
          </Link>
        )}
      </div>
      {children && <div className="mt-3 flex flex-col gap-3">{children}</div>}
    </header>
  );
}

/* ---------- Khối nội dung ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl border border-line bg-surface p-3.5", className)}>{children}</div>;
}

/* ---------- Nút ---------- */
type BtnVariant = "primary" | "outline" | "ghost" | "danger" | "dashed";
const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-sky text-sky-ink font-bold active:brightness-95",
  outline: "border-[1.5px] border-accent text-accent font-bold bg-surface",
  ghost: "border border-line-strong bg-surface text-text-2 font-semibold",
  danger: "border border-danger text-danger font-semibold bg-surface",
  dashed: "border-[1.5px] border-dashed border-accent bg-surface text-accent-dark font-bold",
};
export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "flex min-h-12 items-center justify-center gap-2 rounded-[14px] px-4 text-base disabled:opacity-50",
        btnStyles[variant],
        className
      )}
    />
  );
}

export function LinkButton({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: BtnVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cx("flex min-h-12 items-center justify-center gap-2 rounded-[14px] px-4 text-base", btnStyles[variant], className)}
    >
      {children}
    </Link>
  );
}

/* ---------- Ô nhập ---------- */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-text-2">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-12 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-base text-text placeholder:text-muted/80";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputCls, "appearance-auto", props.className)} />;
}

/* ---------- Chọn một trong nhiều ---------- */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="tablist" className="grid gap-1 rounded-xl bg-chip p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "h-10 rounded-[9px] text-sm",
            o.value === value ? "bg-surface font-bold text-text shadow-sm" : "font-semibold text-text-2"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "h-11 rounded-xl text-[15px]",
        active ? "border-2 border-accent bg-accent-soft font-bold text-accent-dark" : "border border-line-strong bg-surface font-semibold text-text-2"
      )}
    >
      {children}
    </button>
  );
}

/* ---------- Tăng / giảm số lượng ---------- */
export function QtyStepper({ value, onChange, max }: { value: number; onChange: (v: number) => void; max?: number }) {
  const btn = "flex h-10 w-10 items-center justify-center rounded-[10px] border border-line-strong bg-surface text-xl font-bold";
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" className={btn} aria-label="Giảm số lượng" onClick={() => onChange(Math.max(1, value - 1))}>
        −
      </button>
      <span className="min-w-7 text-center text-lg font-bold">{value}</span>
      <button
        type="button"
        className={btn}
        aria-label="Tăng số lượng"
        onClick={() => onChange(max != null ? Math.min(max, value + 1) : value + 1)}
      >
        +
      </button>
    </div>
  );
}

/* ---------- Nhãn tồn kho ---------- */
export function StockBadge({ product, long }: { product: Pick<Product, "stock" | "min_stock">; long?: boolean }) {
  const s = stockState(product);
  if (s === "out") return <span className="rounded-lg bg-danger px-2 py-1 text-xs font-bold text-white">Hết hàng</span>;
  if (s === "low")
    return (
      <span className="rounded-lg bg-warn-soft px-2 py-1 text-xs font-bold text-warn">
        Sắp hết · {long ? "còn " : ""}
        {product.stock}
      </span>
    );
  return <span className="rounded-lg bg-accent-soft px-2 py-1 text-xs font-bold text-accent-dark">Còn {product.stock}</span>;
}

/* ---------- Thông báo ---------- */
export function Notice({ kind = "success", children }: { kind?: "success" | "error" | "info"; children: ReactNode }) {
  const cls =
    kind === "error"
      ? "bg-danger-soft text-danger"
      : kind === "info"
        ? "bg-chip text-text-2"
        : "bg-accent-soft text-accent-dark";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cx("rounded-2xl px-3.5 py-3 text-[15px] font-semibold", cls)}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl bg-surface px-4 py-7 text-center text-[15px] text-muted">{children}</div>;
}

export function Loading() {
  return <div className="py-10 text-center text-sm text-muted">Đang tải…</div>;
}

/** Thanh hành động cố định phía trên thanh menu dưới. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-line bg-surface px-4 py-3">
      {children}
    </div>
  );
}

export function OwnerOnly({ children }: { children: ReactNode }) {
  const { isOwner } = useProfile();
  if (!isOwner)
    return (
      <div className="p-4">
        <Notice kind="info">Chức năng này chỉ dành cho chủ cửa hàng.</Notice>
      </div>
    );
  return <>{children}</>;
}
