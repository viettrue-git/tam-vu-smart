"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { addDays, errMsg, fmtDateLong, fmtMoney, fmtNum, normalize, parseMoney, todayVN } from "@/lib/format";
import { EXPENSE_CATEGORIES, expenseCategoryLabel, type Expense, type ExpenseCategory } from "@/lib/types";
import { Button, Card, Choice, Empty, Field, Input, Loading, Notice, OwnerOnly, PageHeader, Segmented, Select, cx } from "@/components/ui";
import { IconDownload, IconPlus } from "@/components/icons";

type Period = "today" | "7d" | "30d" | "month";
type CategoryFilter = "all" | ExpenseCategory;
type PaymentMethod = Expense["payment_method"];

function range(p: Period): [string, string] {
  const t = todayVN();
  if (p === "today") return [t, t];
  if (p === "7d") return [addDays(t, -6), t];
  if (p === "30d") return [addDays(t, -29), t];
  return [t.slice(0, 8) + "01", t];
}

const friendlyError = (e: unknown) => {
  const message = errMsg(e);
  if (/expenses|schema cache|does not exist|relation/i.test(message)) {
    return "Chưa bật bảng chi phí trên Supabase. Hãy chạy file supabase/migrations/0005_expenses.sql trong SQL Editor rồi tải lại trang.";
  }
  return message;
};

export default function ChiPhiPage() {
  return (
    <OwnerOnly>
      <Expenses />
    </OwnerOnly>
  );
}

function Expenses() {
  const [period, setPeriod] = useState<Period>("month");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [list, setList] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [formCategory, setFormCategory] = useState<ExpenseCategory>("utilities");
  const [expenseDate, setExpenseDate] = useState(todayVN());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [payee, setPayee] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [from, to] = range(period);
    const { data, error } = await supabaseBrowser()
      .from("expenses")
      .select("*")
      .gte("expense_date", from)
      .lte("expense_date", to)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      setList([]);
      setMsg({ kind: "error", text: friendlyError(error) });
      return;
    }
    setList((data as Expense[]) ?? []);
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  const searched = useMemo(() => {
    const q = normalize(query);
    if (!q) return list;
    return list.filter((e) =>
      normalize(`${e.title} ${e.payee} ${e.note} ${expenseCategoryLabel(e.category)}`).includes(q)
    );
  }, [list, query]);

  const visible = useMemo(
    () => (category === "all" ? searched : searched.filter((e) => e.category === category)),
    [searched, category]
  );

  const total = visible.reduce((sum, e) => sum + e.amount, 0);
  const cashTotal = visible.filter((e) => e.payment_method === "cash").reduce((sum, e) => sum + e.amount, 0);
  const transferTotal = total - cashTotal;

  const byCategory = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    searched.forEach((e) => totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount));
    return EXPENSE_CATEGORIES.map((c) => ({ ...c, total: totals.get(c.value) ?? 0 }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [searched]);
  const maxCategory = Math.max(1, ...byCategory.map((c) => c.total));

  const grouped = useMemo(() => {
    const groups = new Map<string, Expense[]>();
    visible.forEach((e) => {
      const rows = groups.get(e.expense_date) ?? [];
      rows.push(e);
      groups.set(e.expense_date, rows);
    });
    return [...groups.entries()];
  }, [visible]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setFormCategory("utilities");
    setExpenseDate(todayVN());
    setPaymentMethod("cash");
    setPayee("");
    setNote("");
  };

  const openAdd = () => {
    resetForm();
    setMsg(null);
    setShowForm(true);
  };

  const openEdit = (e: Expense) => {
    setEditingId(e.id);
    setTitle(e.title);
    setAmount(fmtNum(e.amount));
    setFormCategory(e.category);
    setExpenseDate(e.expense_date);
    setPaymentMethod(e.payment_method);
    setPayee(e.payee);
    setNote(e.note);
    setMsg(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    const value = parseMoney(amount);
    if (!title.trim()) return setMsg({ kind: "error", text: "Nhập nội dung chi" });
    if (value <= 0) return setMsg({ kind: "error", text: "Nhập số tiền chi" });
    if (!expenseDate) return setMsg({ kind: "error", text: "Chọn ngày chi" });
    if (expenseDate > todayVN()) return setMsg({ kind: "error", text: "Không thể ghi chi phí cho ngày trong tương lai" });

    const payload = {
      expense_date: expenseDate,
      category: formCategory,
      title: title.trim(),
      amount: value,
      payment_method: paymentMethod,
      payee: payee.trim(),
      note: note.trim(),
    };

    setSaving(true);
    setMsg(null);
    const sb = supabaseBrowser();
    const { error } = editingId
      ? await sb.from("expenses").update(payload).eq("id", editingId)
      : await sb.from("expenses").insert(payload);
    setSaving(false);
    if (error) return setMsg({ kind: "error", text: friendlyError(error) });

    setMsg({
      kind: "success",
      text: editingId ? "Đã cập nhật khoản chi" : `Đã ghi chi ${fmtMoney(value)}: ${payload.title}`,
    });
    resetForm();
    setShowForm(false);
    load();
  };

  const remove = async (e: Expense) => {
    if (!confirm(`Xoá khoản chi "${e.title}" (${fmtMoney(e.amount)})?`)) return;
    const { error } = await supabaseBrowser().from("expenses").delete().eq("id", e.id);
    if (error) return setMsg({ kind: "error", text: friendlyError(error) });
    if (editingId === e.id) {
      resetForm();
      setShowForm(false);
    }
    setMsg({ kind: "success", text: "Đã xoá khoản chi" });
    load();
  };

  const exportCsv = () => {
    const [from, to] = range(period);
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Ngày chi", "Danh mục", "Nội dung", "Số tiền", "Thanh toán", "Người nhận", "Ghi chú"]];
    [...visible]
      .sort((a, b) => a.expense_date.localeCompare(b.expense_date) || a.id - b.id)
      .forEach((e) =>
        rows.push([
          e.expense_date,
          expenseCategoryLabel(e.category),
          e.title,
          String(e.amount),
          e.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản",
          e.payee,
          e.note,
        ])
      );
    const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `chi-phi_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="Chi phí"
        right={
          <button
            type="button"
            onClick={exportCsv}
            disabled={visible.length === 0}
            className="flex h-10 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-text-2 disabled:opacity-50"
          >
            <IconDownload />
            Xuất Excel
          </button>
        }
      >
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: "today", label: "Hôm nay" },
            { value: "7d", label: "7 ngày" },
            { value: "30d", label: "30 ngày" },
            { value: "month", label: "Tháng này" },
          ]}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_150px] gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nội dung, người nhận…"
            aria-label="Tìm khoản chi"
          />
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryFilter)}
            aria-label="Lọc theo danh mục chi phí"
          >
            <option value="all">Mọi danh mục</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>
      </PageHeader>

      <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

        <div className="rounded-2xl bg-danger-soft p-3.5 text-danger">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-semibold">Tổng chi đang xem</span>
            <span className="text-sm font-semibold">{visible.length} khoản</span>
          </div>
          <p className="mt-1 text-[26px] font-extrabold leading-tight">{fmtMoney(total)}</p>
          <p className="mt-1 text-[13px]">
            Tiền mặt {fmtMoney(cashTotal)} · Chuyển khoản {fmtMoney(transferTotal)}
          </p>
        </div>

        {!showForm && (
          <Button variant="dashed" onClick={openAdd}>
            <IconPlus size={18} /> Ghi khoản chi
          </Button>
        )}

        {showForm && (
          <Card className="flex flex-col gap-3">
            <h2 className="text-base font-bold">{editingId ? "Sửa khoản chi" : "Ghi khoản chi"}</h2>
            <Field label="Nội dung chi">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Tiền điện tháng này"
                autoFocus
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Số tiền">
                <Input
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => {
                    const value = parseMoney(e.target.value);
                    setAmount(value ? fmtNum(value) : "");
                  }}
                  placeholder="0"
                />
              </Field>
              <Field label="Ngày chi">
                <Input type="date" max={todayVN()} value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
              </Field>
            </div>
            <Field label="Danh mục">
              <Select value={formCategory} onChange={(e) => setFormCategory(e.target.value as ExpenseCategory)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Thanh toán">
              <div className="grid grid-cols-2 gap-2">
                <Choice active={paymentMethod === "cash"} onClick={() => setPaymentMethod("cash")}>
                  Tiền mặt
                </Choice>
                <Choice active={paymentMethod === "transfer"} onClick={() => setPaymentMethod("transfer")}>
                  Chuyển khoản
                </Choice>
              </div>
            </Field>
            <Field label="Người / đơn vị nhận (không bắt buộc)">
              <Input value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="Ví dụ: Điện lực, thợ sửa chữa…" />
            </Field>
            <Field label="Ghi chú (không bắt buộc)">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Thông tin thêm về khoản chi" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Huỷ
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? "Đang lưu…" : editingId ? "Lưu thay đổi" : "Ghi chi phí"}
              </Button>
            </div>
          </Card>
        )}

        {byCategory.length > 0 && (
          <Card className="flex flex-col gap-2.5">
            <h2 className="text-base font-bold">Chi theo danh mục</h2>
            {byCategory.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(category === c.value ? "all" : c.value)}
                className="flex flex-col gap-1 text-left"
                aria-pressed={category === c.value}
              >
                <span className="flex justify-between gap-2 text-sm">
                  <span className={cx(category === c.value && "font-bold text-accent-dark")}>{c.label}</span>
                  <span className="shrink-0 font-bold">{fmtMoney(c.total)}</span>
                </span>
                <span className="h-2 rounded bg-chip">
                  <span
                    className="block h-2 rounded bg-danger"
                    style={{ width: `${Math.round((c.total / maxCategory) * 100)}%` }}
                  />
                </span>
              </button>
            ))}
          </Card>
        )}

        {loading && <Loading />}
        {!loading && visible.length === 0 && (
          <Empty>
            {list.length === 0
              ? "Chưa có khoản chi nào trong kỳ này. Bấm “Ghi khoản chi” để ghi khoản đầu tiên."
              : "Không có khoản chi nào khớp bộ lọc."}
          </Empty>
        )}

        {!loading &&
          grouped.map(([date, rows]) => (
            <section key={date} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-sm font-bold text-text-2">{fmtDateLong(date)}</h2>
                <span className="text-sm font-bold text-danger">
                  −{fmtMoney(rows.reduce((sum, e) => sum + e.amount, 0))}
                </span>
              </div>
              <Card className="flex flex-col p-0">
                {rows.map((e) => (
                  <div key={e.id} className="flex flex-col gap-1.5 border-b border-chip px-3.5 py-3 last:border-0">
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold">{e.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {expenseCategoryLabel(e.category)} · {e.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"}
                          {e.payee ? ` · ${e.payee}` : ""}
                        </span>
                        {e.note && <span className="mt-0.5 block text-[13px] text-text-2">{e.note}</span>}
                      </span>
                      <span className="shrink-0 font-extrabold text-danger">−{fmtMoney(e.amount)}</span>
                    </div>
                    <div className="flex gap-4">
                      <button type="button" onClick={() => openEdit(e)} className="min-h-9 text-sm font-semibold text-accent">
                        Sửa
                      </button>
                      <button type="button" onClick={() => remove(e)} className="min-h-9 text-sm font-semibold text-danger">
                        Xoá
                      </button>
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          ))}
      </main>
    </>
  );
}
