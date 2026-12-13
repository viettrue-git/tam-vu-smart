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
  categories?: { name: string } | null;
  /** Chỉ có khi người xem là Chủ */
  cost?: number;
};

export type Supplier = { id: number; name: string; phone: string; address: string; debt: number };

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
  source: "counter" | "daybook";
  payment_method: "cash" | "transfer";
  customer: string;
  note: string;
  total: number;
  status: "done" | "cancelled";
  seller: string;
  items: { name: string; unit: string; warranty: string; qty: number; unit_price: number }[];
  store: StoreSettings | null;
};

export type StockState ="ok" | "low" | "out";

export const stockState = (p: Pick<Product, "stock" | "min_stock">): StockState =>
  p.stock <= 0 ? "out" : p.stock <= p.min_stock ? "low" : "ok";
