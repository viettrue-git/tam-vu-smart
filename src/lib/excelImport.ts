import type ExcelJS from "exceljs";
import { normalize } from "./format";
import type { Category, Spec } from "./types";

/**
 * Import sản phẩm từ file Excel khi nhập hàng.
 * Quy tắc nghiệp vụ nằm trong ticket docs/product/stories/2026-12-21-import-san-pham-excel.md.
 * File này chỉ chứa logic đọc/kiểm tra dữ liệu và tạo file mẫu;
 * ghi dữ liệu (tạo sản phẩm, phiếu nhập) nằm ở màn hình import.
 */

export const MAX_IMPORT_ROWS = 500;

export type ImportColumnKey =
  | "code"
  | "name"
  | "brand"
  | "category"
  | "unit"
  | "price"
  | "cost"
  | "qty"
  | "minStock"
  | "warranty"
  | "onlineVisible"
  | "specs";

export const IMPORT_COLUMNS: { key: ImportColumnKey; label: string; width: number }[] = [
  { key: "code", label: "Mã sản phẩm *", width: 16 },
  { key: "name", label: "Tên sản phẩm *", width: 34 },
  { key: "brand", label: "Thương hiệu", width: 16 },
  { key: "category", label: "Danh mục", width: 16 },
  { key: "unit", label: "Đơn vị", width: 10 },
  { key: "price", label: "Giá bán *", width: 16 },
  { key: "cost", label: "Giá nhập", width: 16 },
  { key: "qty", label: "Số lượng nhập", width: 15 },
  { key: "minStock", label: "Báo sắp hết khi còn", width: 18 },
  { key: "warranty", label: "Bảo hành", width: 14 },
  { key: "onlineVisible", label: "Hiển thị online", width: 16 },
  { key: "specs", label: "Thông số", width: 42 },
];

/** Tên cột sau khi bỏ dấu, bỏ dấu * và khoảng trắng thừa → khóa cột. */
const HEADER_KEYS: Record<string, ImportColumnKey> = {
  "ma san pham": "code",
  "ten san pham": "name",
  "thuong hieu": "brand",
  "danh muc": "category",
  "don vi": "unit",
  "gia ban": "price",
  "gia nhap": "cost",
  "so luong nhap": "qty",
  "bao sap het khi con": "minStock",
  "bao hanh": "warranty",
  "hien thi online": "onlineVisible",
  "thong so": "specs",
};

export function headerKey(label: unknown): ImportColumnKey | null {
  if (typeof label !== "string") return null;
  const key = normalize(label).replace(/\*/g, " ").replace(/\s+/g, " ").trim();
  return HEADER_KEYS[key] ?? null;
}

/** Sản phẩm đã có trong app, dùng để đối chiếu theo mã. */
export type ExistingProduct = {
  id: number;
  code: string;
  name: string;
  stock: number;
  active: boolean;
  cost: number;
};

export type ImportLine = {
  rowNum: number;
  qty: number;
  costFilled: boolean;
  /** Giá nhập hiệu lực: dòng có điền thì dùng giá đó; trống thì giữ giá vốn cũ (sản phẩm mới là 0). */
  unitCost: number;
};

export type ImportGroup = {
  code: string;
  kind: "new" | "existing";
  existing?: ExistingProduct;
  name: string;
  brand: string;
  categoryName: string;
  unit: string;
  price: number;
  minStock: number;
  warranty: string;
  onlineVisible: boolean;
  specs: Spec[];
  lines: ImportLine[];
  rowNums: number[];
  totalQty: number;
  totalMoney: number;
};

export type ImportRowError = { rowNum: number; code: string; message: string };

export type ImportPreview = {
  groups: ImportGroup[];
  errors: ImportRowError[];
  /** Tên danh mục chưa có trong app, sẽ được tự tạo khi xác nhận. */
  newCategoryNames: string[];
  totalMoney: number;
  newCount: number;
  existingCount: number;
  /** Số dòng có số lượng lớn hơn 0, tức số dòng vào phiếu nhập. */
  stockLineCount: number;
};

type RawRow = { rowNum: number; values: Partial<Record<ImportColumnKey, unknown>> };

const isBlank = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");

function cellText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "";
}

/**
 * Đọc số tiền từ ô Excel: số thuần, hoặc chữ có dấu phân cách nghìn
 * ("1.250.000", "1,250,000", kèm "đ"). Trả null nếu để trống, NaN nếu không đọc được.
 */
function parseMoneyCell(v: unknown): number | null {
  if (isBlank(v)) return null;
  if (typeof v === "number") return v < 0 ? NaN : Math.round(v);
  if (typeof v !== "string") return NaN;
  const s = v.trim().toLowerCase().replace(/\s+/g, "").replace(/(vnđ|vnd|đ)$/, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return parseInt(s.replace(/[.,]/g, ""), 10);
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  if (/^\d+[.,]\d{1,2}$/.test(s)) return Math.round(parseFloat(s.replace(",", ".")));
  return NaN;
}

/** Đọc số nguyên không âm (số lượng, mức báo sắp hết). Null nếu trống, NaN nếu sai. */
function parseIntCell(v: unknown): number | null {
  if (isBlank(v)) return null;
  if (typeof v === "number") return Number.isInteger(v) && v >= 0 ? v : NaN;
  if (typeof v !== "string") return NaN;
  const s = v.trim().replace(/\s+/g, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return parseInt(s.replace(/[.,]/g, ""), 10);
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  return NaN;
}

/** "Có"/"Không" (không dấu cũng được), true/false, 1/0. Null nếu trống, undefined nếu sai. */
function parseOnlineCell(v: unknown): boolean | null | undefined {
  if (isBlank(v)) return null;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v === 1 ? true : v === 0 ? false : undefined;
  const s = normalize(cellText(v));
  if (s === "co" || s === "yes" || s === "true") return true;
  if (s === "khong" || s === "no" || s === "false") return false;
  return undefined;
}

/** "Dung tích: 1.8L; Công suất: 700W" → [{k, v}]. Đoạn không có dấu hai chấm bị bỏ qua. */
function parseSpecsCell(v: unknown): Spec[] {
  const text = cellText(v);
  if (!text) return [];
  return text
    .split(";")
    .map((part) => {
      const i = part.indexOf(":");
      if (i < 0) return null;
      const k = part.slice(0, i).trim();
      const val = part.slice(i + 1).trim();
      return k && val ? { k, v: val } : null;
    })
    .filter((s): s is Spec => s !== null);
}

type ParsedRow = {
  rowNum: number;
  code: string;
  name: string;
  brand: string;
  categoryName: string;
  unit: string;
  price: number | null;
  cost: number | null;
  qty: number;
  minStock: number | null;
  warranty: string;
  onlineVisible: boolean | null;
  specs: Spec[];
};

/**
 * Kiểm tra các dòng đã đọc từ file, đối chiếu mã với sản phẩm đã có,
 * gộp trùng mã trong file và phân loại tạo mới / cộng tồn / lỗi.
 */
export function buildImportPreview(
  rows: RawRow[],
  existingByCode: Map<string, ExistingProduct>,
  categories: Category[]
): ImportPreview {
  const errors: ImportRowError[] = [];
  const parsed: ParsedRow[] = [];

  for (const row of rows) {
    const v = row.values;
    if (Object.values(v).every(isBlank)) continue; // dòng trống hẳn thì bỏ qua
    const code = cellText(v.code);
    const fail = (message: string) => errors.push({ rowNum: row.rowNum, code, message });

    if (!code) {
      fail("Thiếu mã sản phẩm");
      continue;
    }
    const qty = parseIntCell(v.qty);
    if (Number.isNaN(qty)) {
      fail("Số lượng nhập phải là số nguyên không âm");
      continue;
    }
    const cost = parseMoneyCell(v.cost);
    if (Number.isNaN(cost)) {
      fail("Giá nhập không đọc được");
      continue;
    }
    const price = parseMoneyCell(v.price);
    if (Number.isNaN(price)) {
      fail("Giá bán không đọc được");
      continue;
    }
    const minStock = parseIntCell(v.minStock);
    if (Number.isNaN(minStock)) {
      fail("Mức báo sắp hết phải là số nguyên không âm");
      continue;
    }
    const onlineVisible = parseOnlineCell(v.onlineVisible);
    if (onlineVisible === undefined) {
      fail("Hiển thị online chỉ ghi Có hoặc Không");
      continue;
    }
    parsed.push({
      rowNum: row.rowNum,
      code,
      name: cellText(v.name),
      brand: cellText(v.brand),
      categoryName: cellText(v.category),
      unit: cellText(v.unit),
      price,
      cost,
      qty: qty ?? 0,
      minStock,
      warranty: cellText(v.warranty),
      onlineVisible,
      specs: parseSpecsCell(v.specs),
    });
  }

  // Gộp các dòng cùng mã, giữ thứ tự xuất hiện đầu tiên.
  const byCode = new Map<string, ParsedRow[]>();
  for (const r of parsed) {
    const list = byCode.get(r.code) ?? [];
    list.push(r);
    byCode.set(r.code, list);
  }

  const groups: ImportGroup[] = [];
  const knownCategoryNames = new Set(categories.map((c) => normalize(c.name)));
  const newCategoryNames: string[] = [];
  const seenNewCategories = new Set<string>();

  for (const [code, list] of byCode) {
    const existing = existingByCode.get(code);
    const firstText = (pick: (r: ParsedRow) => string) => list.map(pick).find((s) => s !== "") ?? "";

    if (existing && !existing.active) {
      for (const r of list)
        errors.push({
          rowNum: r.rowNum,
          code,
          message: "Mã này là sản phẩm đã ngừng bán, hãy mở bán lại trong app trước khi nhập",
        });
      continue;
    }

    const name = existing ? existing.name : firstText((r) => r.name);
    const price = list.map((r) => r.price).find((p) => p !== null) ?? null;
    if (!existing && !name) {
      for (const r of list) errors.push({ rowNum: r.rowNum, code, message: "Sản phẩm mới cần tên sản phẩm" });
      continue;
    }
    if (!existing && (price === null || price <= 0)) {
      for (const r of list)
        errors.push({ rowNum: r.rowNum, code, message: "Sản phẩm mới cần giá bán lớn hơn 0" });
      continue;
    }

    const categoryName = existing ? "" : firstText((r) => r.categoryName);
    if (categoryName && !knownCategoryNames.has(normalize(categoryName)) && !seenNewCategories.has(normalize(categoryName))) {
      seenNewCategories.add(normalize(categoryName));
      newCategoryNames.push(categoryName);
    }

    const lines: ImportLine[] = list.map((r) => ({
      rowNum: r.rowNum,
      qty: r.qty,
      costFilled: r.cost !== null,
      unitCost: r.cost ?? existing?.cost ?? 0,
    }));

    groups.push({
      code,
      kind: existing ? "existing" : "new",
      existing,
      name,
      brand: firstText((r) => r.brand),
      categoryName,
      unit: firstText((r) => r.unit) || "chiếc",
      price: price ?? 0,
      minStock: list.map((r) => r.minStock).find((n) => n !== null) ?? 3,
      warranty: firstText((r) => r.warranty) || "12 tháng",
      onlineVisible: list.map((r) => r.onlineVisible).find((b) => b !== null) ?? true,
      specs: list.find((r) => r.specs.length > 0)?.specs ?? [],
      lines,
      rowNums: list.map((r) => r.rowNum),
      totalQty: lines.reduce((s, l) => s + l.qty, 0),
      totalMoney: lines.reduce((s, l) => s + l.qty * l.unitCost, 0),
    });
  }

  errors.sort((a, b) => a.rowNum - b.rowNum);
  return {
    groups,
    errors,
    newCategoryNames,
    totalMoney: groups.reduce((s, g) => s + g.totalMoney, 0),
    newCount: groups.filter((g) => g.kind === "new").length,
    existingCount: groups.filter((g) => g.kind === "existing").length,
    stockLineCount: groups.reduce((s, g) => s + g.lines.filter((l) => l.qty > 0).length, 0),
  };
}

/* ---------- File mẫu ---------- */

const EXAMPLE_ROWS: (string | number)[][] = [
  ["NC018", "Nồi cơm điện 1.8L", "Sunhouse", "Nồi cơm", "chiếc", 1250000, 980000, 10, 3, "12 tháng", "Có", "Dung tích: 1.8L; Công suất: 700W; Xuất xứ: Việt Nam"],
  ["QM12", "Quạt máy 1m2", "Senko", "Quạt", "chiếc", 890000, 650000, 5, 2, "12 tháng", "Có", "Chiều cao: 1.2m"],
  ["CH28", "Chảo chống dính 28cm", "", "Chảo & nồi", "chiếc", 320000, "", 0, 3, "", "Không", "Đường kính: 28cm"],
];

const GUIDE_ROWS: [string, string][] = [
  ["Điền ở đâu", "Điền mỗi sản phẩm một dòng ở sheet “Sản phẩm”, bắt đầu từ dòng 2. Không xóa và không đổi tên hàng tiêu đề ở dòng 1. Tối đa 500 dòng mỗi lần import."],
  ["Mã sản phẩm *", "Bắt buộc. Là mã/mã vạch của sản phẩm, dùng để đối chiếu: mã chưa có trong app sẽ tạo sản phẩm mới, mã đã có sẽ cộng thêm tồn kho. Giữ mã nhất quán, không để khoảng trắng thừa."],
  ["Tên sản phẩm *", "Bắt buộc với sản phẩm mới. Với mã đã có trong app, tên trong file bị bỏ qua (app giữ tên cũ)."],
  ["Thương hiệu", "Không bắt buộc, ví dụ Sunhouse, Senko."],
  ["Danh mục", "Ghi tên danh mục, ví dụ Nồi cơm, Quạt. Tên chưa có trong app sẽ được tự tạo thành danh mục mới. Để trống thì sản phẩm không thuộc danh mục nào."],
  ["Đơn vị", "Ví dụ chiếc, bộ, cái. Để trống mặc định là “chiếc”."],
  ["Giá bán *", "Bắt buộc lớn hơn 0 với sản phẩm mới. Ghi số tiền đồng, ví dụ 1250000 hoặc 1.250.000. Với mã đã có, cột này bị bỏ qua."],
  ["Giá nhập", "Giá vốn mỗi sản phẩm. Có điền thì app cập nhật giá vốn mới nhất theo giá này. Để trống: sản phẩm đã có giữ giá vốn cũ, sản phẩm mới giá vốn 0. Chỉ chủ cửa hàng thấy giá nhập."],
  ["Số lượng nhập", "Số lượng nhập vào kho lần này. Để trống hoặc 0 nghĩa là chỉ tạo sản phẩm mới (nếu chưa có), không cộng tồn. Số lượng lớn hơn 0 sẽ vào một phiếu nhập như nhập tay, kèm nhà cung cấp và tiền đã trả bạn chọn trong app khi import."],
  ["Báo sắp hết khi còn", "Tồn kho xuống tới mức này app sẽ báo sắp hết. Để trống mặc định 3."],
  ["Bảo hành", "Ví dụ 12 tháng, 24 tháng. Để trống mặc định 12 tháng với sản phẩm mới."],
  ["Hiển thị online", "Chọn Có để khách xem được trên cửa hàng online, Không để ẩn. Để trống là Có. Sản phẩm import chưa có ảnh, nhớ bổ sung ảnh trong app sau."],
  ["Thông số", "Ghi dạng “Tên: giá trị” cách nhau bằng dấu chấm phẩy, ví dụ: Dung tích: 1.8L; Công suất: 700W. Không bắt buộc."],
  ["Trùng mã trong file", "Cùng một mã xuất hiện nhiều dòng sẽ được gộp số lượng thành một dòng khi xem trước trong app."],
  ["Dòng lỗi", "Dòng thiếu mã/tên, sản phẩm mới thiếu giá bán, hoặc số lượng âm sẽ bị loại và app báo rõ số dòng. Dòng đúng vẫn nhập được; sửa file rồi import lại phần còn thiếu."],
  ["Trước khi xác nhận", "App luôn hiện màn hình xem trước: dòng nào tạo mới, dòng nào cộng tồn, dòng nào lỗi, tổng tiền nhập. Chưa bấm xác nhận thì chưa có gì thay đổi trong dữ liệu."],
];

/** Tạo file mẫu .xlsx giống hệt mẫu giao kèm kế hoạch: Sản phẩm / Ví dụ / Hướng dẫn. */
export function buildTemplateWorkbook(ExcelJSLib: typeof ExcelJS): ExcelJS.Workbook {
  const wb = new ExcelJSLib.Workbook();

  const styleHeader = (ws: ExcelJS.Worksheet) => {
    IMPORT_COLUMNS.forEach((col, i) => {
      const cell = ws.getCell(1, i + 1);
      cell.value = col.label;
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0277BD" } };
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        left: { style: "thin", color: { argb: "FFB0BEC5" } },
        right: { style: "thin", color: { argb: "FFB0BEC5" } },
        top: { style: "thin", color: { argb: "FFB0BEC5" } },
        bottom: { style: "thin", color: { argb: "FFB0BEC5" } },
      };
      ws.getColumn(i + 1).width = col.width;
    });
    ws.getRow(1).height = 32;
    ws.views = [{ state: "frozen", ySplit: 1 }];
  };

  const ws = wb.addWorksheet("Sản phẩm");
  styleHeader(ws);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: IMPORT_COLUMNS.length } };
  for (let row = 2; row <= MAX_IMPORT_ROWS + 1; row++) {
    ws.getCell(row, 6).numFmt = "#,##0";
    ws.getCell(row, 7).numFmt = "#,##0";
    ws.getCell(row, 8).numFmt = "0";
    ws.getCell(row, 9).numFmt = "0";
  }
  // exceljs có dataValidations khi chạy nhưng bản type kèm theo chưa khai báo.
  const validations = (
    ws as unknown as { dataValidations: { add: (range: string, rule: ExcelJS.DataValidation) => void } }
  ).dataValidations;
  validations.add(`K2:K${MAX_IMPORT_ROWS + 1}`, {
    type: "list",
    allowBlank: true,
    formulae: ['"Có,Không"'],
    showErrorMessage: true,
    errorTitle: "Hiển thị online",
    error: "Chỉ chọn Có hoặc Không (hoặc để trống).",
    promptTitle: "Hiển thị online",
    prompt: "Chọn Có để khách xem được trên cửa hàng online, Không để ẩn. Để trống = Có.",
    showInputMessage: true,
  });

  const ex = wb.addWorksheet("Ví dụ");
  styleHeader(ex);
  EXAMPLE_ROWS.forEach((row, r) => {
    row.forEach((val, c) => {
      if (val === "") return;
      const cell = ex.getCell(r + 2, c + 1);
      cell.value = val;
      if (c === 5 || c === 6) cell.numFmt = "#,##0";
    });
  });
  const note = ex.getCell(EXAMPLE_ROWS.length + 3, 1);
  note.value = "Đây là dòng ví dụ để xem cách điền — hãy điền sản phẩm thật ở sheet “Sản phẩm”, đừng import sheet này.";
  note.font = { italic: true, color: { argb: "FF666666" } };
  ex.mergeCells(EXAMPLE_ROWS.length + 3, 1, EXAMPLE_ROWS.length + 3, 8);

  const hd = wb.addWorksheet("Hướng dẫn");
  hd.getColumn(1).width = 28;
  hd.getColumn(2).width = 95;
  const title = hd.getCell(1, 1);
  title.value = "Hướng dẫn điền file import sản phẩm — Tâm Vũ Smart";
  title.font = { bold: true, size: 14, color: { argb: "FF0277BD" } };
  hd.mergeCells(1, 1, 1, 2);
  GUIDE_ROWS.forEach(([label, text], i) => {
    const r = i + 3;
    const a = hd.getCell(r, 1);
    a.value = label;
    a.font = { bold: true };
    a.alignment = { vertical: "top", wrapText: true };
    const b = hd.getCell(r, 2);
    b.value = text;
    b.alignment = { vertical: "top", wrapText: true };
    hd.getRow(r).height = text.length < 160 ? 30 : 45;
  });

  return wb;
}
