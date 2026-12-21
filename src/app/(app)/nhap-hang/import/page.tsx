"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type ExcelJS from "exceljs";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtMoney, fmtNum, normalize, parseMoney, todayVN } from "@/lib/format";
import type { Category, Supplier } from "@/lib/types";
import {
  buildImportPreview,
  buildTemplateWorkbook,
  headerKey,
  MAX_IMPORT_ROWS,
  type ExistingProduct,
  type ImportColumnKey,
  type ImportPreview,
} from "@/lib/excelImport";
import { ActionBar, Button, Card, Choice, Field, Input, LinkButton, Notice, OwnerOnly, PageHeader, Select } from "@/components/ui";
import { IconDownload } from "@/components/icons";

type PayMode = "full" | "half" | "debt" | "custom";

export default function ImportExcelPage() {
  return (
    <>
      <PageHeader title="Nhập từ Excel" back="/nhap-hang" />
      <OwnerOnly>
        <ImportForm />
      </OwnerOnly>
    </>
  );
}

/** Ô Excel có thể là công thức, chữ nhiều đoạn, liên kết… — rút về giá trị thường. */
function cellPrimitive(v: ExcelJS.CellValue): unknown {
  if (v == null) return null;
  if (typeof v === "object") {
    if (v instanceof Date) return v;
    if ("result" in v) return v.result ?? null;
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return v.text;
    return null;
  }
  return v;
}

function ImportForm() {
  const [existingByCode, setExistingByCode] = useState<Map<string, ExistingProduct>>(new Map());
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [supplierId, setSupplierId] = useState("");
  const [newSupplier, setNewSupplier] = useState("");
  const [day, setDay] = useState(todayVN());
  const [payMode, setPayMode] = useState<PayMode>("full");
  const [customPaid, setCustomPaid] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMeta = useCallback(async () => {
    const sb = supabaseBrowser();
    const [prodRes, costRes, catRes, supRes] = await Promise.all([
      sb.from("products").select("id, code, name, stock, active").range(0, 4999),
      sb.from("product_costs").select("product_id, cost").range(0, 4999),
      sb.from("categories").select("*").order("sort"),
      sb.from("suppliers").select("*").order("name"),
    ]);
    const costs = new Map<number, number>(
      ((costRes.data ?? []) as { product_id: number; cost: number }[]).map((c) => [c.product_id, c.cost])
    );
    const byCode = new Map<string, ExistingProduct>();
    for (const p of (prodRes.data ?? []) as Omit<ExistingProduct, "cost">[])
      byCode.set(p.code, { ...p, cost: costs.get(p.id) ?? 0 });
    setExistingByCode(byCode);
    setCategories((catRes.data as Category[]) ?? []);
    setSuppliers((supRes.data as Supplier[]) ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const total = preview?.totalMoney ?? 0;
  const paid =
    payMode === "full" ? total : payMode === "half" ? Math.round(total / 2) : payMode === "debt" ? 0 : Math.min(parseMoney(customPaid), total);
  const supplier = suppliers.find((s) => String(s.id) === supplierId);
  const hasStockLines = (preview?.stockLineCount ?? 0) > 0;

  const downloadTemplate = async () => {
    setMsg(null);
    try {
      const ExcelJSLib = (await import("exceljs")).default;
      const buffer = await buildTemplateWorkbook(ExcelJSLib).xlsx.writeBuffer();
      const url = URL.createObjectURL(
        new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "mau-import-san-pham.xlsx";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setMsg({ kind: "error", text: errMsg(e) });
    }
  };

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng một file sau khi sửa
    if (!file) return;
    setMsg(null);
    setDone(null);
    setPreview(null);
    setFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setMsg({ kind: "error", text: "Chỉ nhận file Excel .xlsx đúng mẫu. Hãy tải file mẫu, điền rồi chọn lại." });
      return;
    }
    setBusy(true);
    try {
      const ExcelJSLib = (await import("exceljs")).default;
      const wb = new ExcelJSLib.Workbook();
      await wb.xlsx.load(await file.arrayBuffer());
      const ws = wb.getWorksheet("Sản phẩm") ?? wb.worksheets[0];
      if (!ws) throw new Error("File không có sheet dữ liệu");

      // Hàng 1 là tiêu đề: đối chiếu theo tên cột, không phụ thuộc thứ tự.
      const colOf = new Map<ImportColumnKey, number>();
      ws.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => {
        const key = headerKey(cellPrimitive(cell.value));
        if (key && !colOf.has(key)) colOf.set(key, col);
      });
      if (!colOf.has("code") || !colOf.has("name") || !colOf.has("price"))
        throw new Error("File thiếu cột Mã sản phẩm / Tên sản phẩm / Giá bán ở hàng tiêu đề. Hãy dùng đúng file mẫu.");

      const rows: { rowNum: number; values: Partial<Record<ImportColumnKey, unknown>> }[] = [];
      for (let r = 2; r <= ws.rowCount; r++) {
        const values: Partial<Record<ImportColumnKey, unknown>> = {};
        let hasValue = false;
        for (const [key, col] of colOf) {
          const v = cellPrimitive(ws.getCell(r, col).value);
          values[key] = v;
          if (v != null && !(typeof v === "string" && v.trim() === "")) hasValue = true;
        }
        if (hasValue) rows.push({ rowNum: r, values });
      }
      if (rows.length === 0) throw new Error("File chưa có dòng sản phẩm nào. Hãy điền từ dòng 2 ở sheet “Sản phẩm”.");
      if (rows.length > MAX_IMPORT_ROWS)
        throw new Error(`File có ${rows.length} dòng, vượt giới hạn ${MAX_IMPORT_ROWS} dòng mỗi lần import. Hãy chia nhỏ file.`);

      setPreview(buildImportPreview(rows, existingByCode, categories));
    } catch (err) {
      setMsg({ kind: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!preview || preview.groups.length === 0) return;
    setMsg(null);
    setBusy(true);
    const sb = supabaseBrowser();
    try {
      // 1) Nhà cung cấp (chỉ khi có dòng nhập kho).
      let sid: number | null = null;
      if (hasStockLines) {
        sid = supplierId === "new" ? null : supplierId ? Number(supplierId) : null;
        if (supplierId === "new") {
          if (!newSupplier.trim()) throw new Error("Nhập tên nhà cung cấp mới");
          const { data, error } = await sb.from("suppliers").insert({ name: newSupplier.trim() }).select("id").single();
          if (error) throw error;
          sid = data.id;
        }
        if (!sid && paid < total) throw new Error("Muốn ghi nợ cần chọn nhà cung cấp");
      }

      // 2) Danh mục mới.
      const categoryIdByName = new Map(categories.map((c) => [normalize(c.name), c.id]));
      if (preview.newCategoryNames.length > 0) {
        const maxSort = categories.reduce((m, c) => Math.max(m, c.sort), 0);
        const { data, error } = await sb
          .from("categories")
          .insert(preview.newCategoryNames.map((name, i) => ({ name, sort: maxSort + 1 + i })))
          .select("id, name");
        if (error) throw error;
        for (const c of data as Category[]) categoryIdByName.set(normalize(c.name), c.id);
      }

      // 3) Sản phẩm mới (tồn 0; số lượng vào qua phiếu nhập ở bước 4).
      const idByCode = new Map<string, number>();
      for (const g of preview.groups) if (g.existing) idByCode.set(g.code, g.existing.id);
      const newGroups = preview.groups.filter((g) => g.kind === "new");
      if (newGroups.length > 0) {
        const baseRows = newGroups.map((g) => ({
          code: g.code,
          name: g.name,
          brand: g.brand,
          category_id: g.categoryName ? categoryIdByName.get(normalize(g.categoryName)) ?? null : null,
          unit: g.unit,
          price: g.price,
          stock: 0,
          min_stock: g.minStock,
          warranty: g.warranty,
          specs: g.specs,
        }));
        let { data, error } = await sb
          .from("products")
          .insert(baseRows.map((r, i) => ({ ...r, online_visible: newGroups[i].onlineVisible })))
          .select("id, code");
        if (error && errMsg(error).includes("online_visible")) {
          // Chưa chạy migration 0006 thì cột online_visible chưa có: lưu phần còn lại.
          ({ data, error } = await sb.from("products").insert(baseRows).select("id, code"));
        }
        if (error) throw error;
        for (const p of data as { id: number; code: string }[]) idByCode.set(p.code, p.id);

        // Sản phẩm mới không có dòng nhập kho: ghi giá vốn trực tiếp như form sản phẩm.
        const costRows = newGroups
          .filter((g) => g.totalQty === 0)
          .map((g) => ({
            product_id: idByCode.get(g.code)!,
            cost: [...g.lines].reverse().find((l) => l.costFilled)?.unitCost ?? 0,
          }));
        if (costRows.length > 0) {
          const { error: ce } = await sb.from("product_costs").upsert(costRows);
          if (ce) throw ce;
        }
      }

      // 4) Một phiếu nhập cho mọi dòng số lượng > 0, như nhập tay.
      // Dòng để trống giá nhập ghi trước để giá vốn cuối cùng là giá đã điền trong file.
      let purchaseId: number | null = null;
      if (hasStockLines) {
        const items = preview.groups
          .flatMap((g) =>
            g.lines
              .filter((l) => l.qty > 0)
              .map((l) => ({ product_id: idByCode.get(g.code)!, qty: l.qty, unit_cost: l.unitCost, filled: l.costFilled }))
          )
          .sort((a, b) => Number(a.filled) - Number(b.filled))
          .map((i) => ({ product_id: i.product_id, qty: i.qty, unit_cost: i.unit_cost }));
        const { data, error } = await sb.rpc("create_purchase", {
          p_supplier_id: sid,
          p_items: items,
          p_paid: paid,
          p_purchase_date: day,
          p_note: note.trim() || `Nhập từ Excel (${fileName})`,
        });
        if (error) throw error;
        purchaseId = data as number;
      }

      const parts: string[] = [];
      if (preview.newCount > 0) parts.push(`tạo mới ${preview.newCount} sản phẩm`);
      if (purchaseId != null)
        parts.push(`phiếu nhập PN-${purchaseId} · ${fmtMoney(total)}${total - paid > 0 ? ` · ghi nợ ${fmtMoney(total - paid)}` : ""}`);
      setDone(`Đã import xong: ${parts.join(", ")}. Tồn kho đã được cộng.`);
      setPreview(null);
      setFileName("");
      setNote("");
      setNewSupplier("");
      if (supplierId === "new" && sid) setSupplierId(String(sid));
      await loadMeta();
    } catch (e) {
      setMsg({
        kind: "error",
        text: `${errMsg(e)} Nếu một phần đã ghi (danh mục/sản phẩm mới), cứ import lại cùng file: mã đã tạo sẽ thành cộng tồn, không tạo trùng.`,
      });
      await loadMeta();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-44 pt-3">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {done && (
        <Card className="flex flex-col gap-3">
          <Notice>{done}</Notice>
          <div className="grid grid-cols-2 gap-2">
            <LinkButton href="/nhap-hang" variant="ghost">
              Về Nhập hàng
            </LinkButton>
            <Button variant="outline" onClick={() => setDone(null)}>
              Import file khác
            </Button>
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <p className="text-[15px] leading-relaxed text-text-2">
          Một lần import là một phiếu nhập của một nhà cung cấp. Tải file mẫu, điền mỗi sản phẩm một dòng, rồi chọn file
          để xem trước trước khi xác nhận.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={downloadTemplate} disabled={busy}>
            <IconDownload size={20} /> Tải file mẫu
          </Button>
          <Button onClick={() => fileRef.current?.click()} disabled={busy || !loaded}>
            {busy ? "Đang đọc file…" : "Chọn file Excel"}
          </Button>
        </div>
        <input ref={fileRef} type="file" accept=".xlsx" hidden onChange={pickFile} />
        {fileName && preview && <span className="text-sm text-muted">File: {fileName}</span>}
      </Card>

      {preview && (
        <>
          <Card className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
              <span>
                Tạo mới <b>{preview.newCount}</b>
              </span>
              <span>
                Cộng tồn <b>{preview.existingCount}</b>
              </span>
              <span className={preview.errors.length > 0 ? "font-semibold text-danger" : ""}>
                Lỗi <b>{preview.errors.length}</b> dòng
              </span>
            </div>
            <div className="flex justify-between border-t border-chip pt-2 text-[15px]">
              <span className="text-muted">Tổng tiền nhập</span>
              <span className="font-extrabold">{fmtMoney(total)}</span>
            </div>
            {preview.newCategoryNames.length > 0 && (
              <p className="text-sm text-text-2">
                Danh mục mới sẽ được tạo: <b>{preview.newCategoryNames.join(", ")}</b>
              </p>
            )}
            {preview.newCount > 0 && (
              <p className="text-sm text-muted">
                Sản phẩm mới chưa có ảnh — nhớ bổ sung ảnh trong từng sản phẩm sau khi import.
              </p>
            )}
            {!hasStockLines && preview.groups.length > 0 && (
              <p className="text-sm text-muted">File này chỉ tạo sản phẩm mới, không phát sinh phiếu nhập hay tiền nợ.</p>
            )}
          </Card>

          {preview.groups.map((g) => (
            <div key={g.code} className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[15px] font-semibold">{g.name}</span>
                <span
                  className={
                    g.kind === "new"
                      ? "shrink-0 rounded-lg bg-accent-soft px-2 py-1 text-xs font-bold text-accent-dark"
                      : "shrink-0 rounded-lg bg-chip px-2 py-1 text-xs font-bold text-text-2"
                  }
                >
                  {g.kind === "new" ? "Tạo mới" : "Cộng tồn"}
                </span>
              </div>
              <span className="text-xs text-muted">
                Mã {g.code}
                {g.rowNums.length > 1 ? ` · gộp từ dòng ${g.rowNums.join(", ")}` : ` · dòng ${g.rowNums[0]}`}
                {g.kind === "new" && g.categoryName ? ` · ${g.categoryName}` : ""}
                {g.kind === "new" ? ` · giá bán ${fmtMoney(g.price)}` : ""}
              </span>
              <span className="text-sm text-text-2">
                {g.totalQty > 0 ? (
                  <>
                    Nhập {fmtNum(g.totalQty)} {g.unit}
                    {g.existing ? ` · tồn ${g.existing.stock} → ${g.existing.stock + g.totalQty}` : ""} ·{" "}
                    <b>{fmtMoney(g.totalMoney)}</b>
                  </>
                ) : (
                  "Không nhập số lượng"
                )}
              </span>
            </div>
          ))}

          {preview.errors.length > 0 && (
            <Card className="flex flex-col gap-1.5">
              <h3 className="text-base font-bold text-danger">Dòng lỗi, sẽ bị loại ({preview.errors.length})</h3>
              {preview.errors.map((e) => (
                <p key={`${e.rowNum}-${e.message}`} className="text-sm text-text-2">
                  Dòng {e.rowNum}
                  {e.code ? ` (mã ${e.code})` : ""}: {e.message}
                </p>
              ))}
              <p className="text-sm text-muted">Dòng đúng vẫn nhập được. Sửa file rồi import lại phần còn thiếu sau.</p>
            </Card>
          )}

          {hasStockLines && (
            <Card className="flex flex-col gap-3">
              <Field label="Nhà cung cấp">
                <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">— Không chọn —</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.debt > 0 ? ` (đang nợ ${fmtMoney(s.debt)})` : ""}
                    </option>
                  ))}
                  <option value="new">+ Thêm nhà cung cấp mới</option>
                </Select>
              </Field>
              {supplierId === "new" && (
                <Input value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} placeholder="Tên nhà cung cấp mới" />
              )}
              <Field label="Ngày nhập">
                <Input type="date" value={day} max={todayVN()} onChange={(e) => setDay(e.target.value)} />
              </Field>
              <span className="text-sm font-semibold text-text-2">Đã trả nhà cung cấp</span>
              <div className="grid grid-cols-4 gap-2">
                <Choice active={payMode === "full"} onClick={() => setPayMode("full")}>
                  Trả đủ
                </Choice>
                <Choice active={payMode === "half"} onClick={() => setPayMode("half")}>
                  Một nửa
                </Choice>
                <Choice active={payMode === "debt"} onClick={() => setPayMode("debt")}>
                  Ghi nợ
                </Choice>
                <Choice active={payMode === "custom"} onClick={() => setPayMode("custom")}>
                  Số khác
                </Choice>
              </div>
              {payMode === "custom" && (
                <Input
                  inputMode="numeric"
                  value={customPaid}
                  onChange={(e) => setCustomPaid(fmtNum(parseMoney(e.target.value)))}
                  placeholder="Số tiền đã trả"
                />
              )}
              <div className="flex justify-between text-[15px]">
                <span className="text-muted">Đã trả</span>
                <span className="font-bold">{fmtMoney(paid)}</span>
              </div>
              <div className="flex justify-between text-[15px]">
                <span className="text-muted">Ghi nợ thêm{supplier ? ` (${supplier.name})` : ""}</span>
                <span className={total - paid > 0 ? "font-extrabold text-warn" : "font-bold text-accent-dark"}>
                  {fmtMoney(total - paid)}
                </span>
              </div>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú phiếu nhập (không bắt buộc)" />
            </Card>
          )}

          <p className="text-center text-sm text-muted">
            Chưa bấm xác nhận thì chưa có gì thay đổi.{" "}
            <Link href="/nhap-hang" className="font-bold text-accent">
              Huỷ, về Nhập hàng
            </Link>
          </p>
        </>
      )}

      <ActionBar>
        <Button className="w-full" onClick={confirm} disabled={busy || !preview || preview.groups.length === 0}>
          {busy
            ? "Đang import…"
            : !preview
              ? "Chọn file để xem trước"
              : hasStockLines
                ? `Xác nhận nhập · ${fmtMoney(total)}`
                : `Tạo ${preview.newCount} sản phẩm mới`}
        </Button>
      </ActionBar>
    </main>
  );
}
