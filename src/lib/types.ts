export type Role = "owner" | "staff";

export type Profile = {
  id: string;
  full_name: string;
  phone: string;
  role: Role;
  active: boolean;
};

export type Category = { id: number; name: string; sort: number };

export type Spec = { k: string; v: string };

export type Product = {
  id: number;
  code: string;
  name: string;
  brand: string;
  category_id: number | null;
  unit: string;
  price: number;
  stock: number;
  min_stock: number;
  warranty: string;
  specs: Spec[];
  image_url: string | null;
  active: boolean;
  /** Hiển thị trên cửa hàng online (migration 0006; thiếu khi chưa chạy SQL) */
  online_visible?: boolean;
  categories?: { name: string } | null;
  /** Chỉ có khi người xem là Chủ */
  cost?: number;
};

export type Supplier = { id: number; name: string; phone: string; address: string; debt: number };

/** Sản phẩm trên trang cửa hàng công khai — chỉ dữ liệu an toàn cho khách. */
export type PublicProduct = {
  id: number;
  name: string;
  brand: string;
  category_id: number | null;
  category_name: string;
  unit: string;
  price: number;
  warranty: string;
  specs: Spec[];
  image_url: string | null;
  in_stock: boolean;
  max_qty: number;
};

export type PublicCatalog = {
  store: { name: string; phone: string; address: string };
  categories: { id: number; name: string }[];
  products: PublicProduct[];
};

export type OnlineOrderStatus = "new" | "confirmed" | "shipping" | "done" | "cancelled";

export const ONLINE_ORDER_STATUS_LABEL: Record<OnlineOrderStatus, string> = {
  new: "Mới",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  done: "Hoàn thành",
  cancelled: "Đã huỷ",
};

export type OnlineOrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  unit: string;
  qty: number;
  unit_price: number;
};

export type OnlineOrder = {
  id: number;
  code: string;
  customer_name: string;
  phone: string;
  address: string;
  note: string;
  payment_method: "cod" | "transfer";
  total: number;
  status: OnlineOrderStatus;
  sale_id: number | null;
  created_at: string;
  updated_at: string;
  items?: OnlineOrderItem[];
};

export type StoreSettings = {
  name: string;
  address: string;
  phone: string;
  footer: string;
  paper: "58" | "80";
  auto_print: boolean;
  bank_bin: string;
  bank_account: string;
  bank_account_name: string;
};

export type Receipt = {
  id: number;
  sale_date: string;
  created_at: string;
  source: "counter" | "daybook" | "online";
  payment_method: "cash" | "transfer";
  customer: string;
  note: string;
  total: number;
  status: "done" | "cancelled";
  seller: string;
  items: { name: string; unit: string; warranty: string; qty: number; unit_price: number }[];
  store: StoreSettings | null;
};

/** Chi phí vận hành hằng ngày, ngoài tiền nhập hàng. */
export const EXPENSE_CATEGORIES = [
  { value: "utilities", label: "Điện nước" },
  { value: "premises", label: "Mặt bằng" },
  { value: "payroll", label: "Lương nhân viên" },
  { value: "transport", label: "Vận chuyển" },
  { value: "repair", label: "Sửa chữa / xây dựng" },
  { value: "supplies", label: "Vật tư / văn phòng" },
  { value: "tax_fees", label: "Thuế / phí" },
  { value: "marketing", label: "Marketing" },
  { value: "other", label: "Khác" },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["value"];

export const expenseCategoryLabel = (category: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === category)?.label ?? "Khác";

export type Expense = {
  id: number;
  expense_date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  payment_method: "cash" | "transfer";
  payee: string;
  note: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type StockState ="ok" | "low" | "out";

export const stockState = (p: Pick<Product, "stock" | "min_stock">): StockState =>
  p.stock <= 0 ? "out" : p.stock <= p.min_stock ? "low" : "ok";
