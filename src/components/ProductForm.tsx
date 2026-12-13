"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtNum, parseMoney } from "@/lib/format";
import type { Category, Product, Spec } from "@/lib/types";
import { ActionBar, Button, Card, Field, Input, Notice, Select } from "./ui";
import { IconX } from "./icons";

type Form = {
  code: string;
  name: string;
  brand: string;
  category_id: string;
  unit: string;
  price: string;
  cost: string;
  stock: string;
  min_stock: string;
  warranty: string;
  specs: Spec[];
};

const empty: Form = {
  code: "",
  name: "",
  brand: "",
  category_id: "",
  unit: "chiếc",
  price: "",
  cost: "",
  stock: "0",
  min_stock: "3",
  warranty: "12 tháng",
  specs: [{ k: "Dung tích", v: "" }, { k: "Công suất", v: "" }, { k: "Xuất xứ", v: "" }],
};

export function ProductForm({ productId }: { productId?: number }) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(empty);
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = productId == null;

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.from("categories").select("*").order("sort").then(({ data }) => setCategories((data as Category[]) ?? []));
    if (!isNew) {
      (async () => {
        const [{ data: p }, { data: c }] = await Promise.all([
          sb.from("products").select("*").eq("id", productId).single(),
          sb.from("product_costs").select("cost").eq("product_id", productId).maybeSingle(),
        ]);
        if (p) {
          const prod = p as Product;
          setForm({
            code: prod.code,
            name: prod.name,
            brand: prod.brand,
            category_id: prod.category_id ? String(prod.category_id) : "",
            unit: prod.unit,
            price: fmtNum(prod.price),
            cost: fmtNum(c?.cost ?? 0),
            stock: String(prod.stock),
            min_stock: String(prod.min_stock),
            warranty: prod.warranty,
            specs: prod.specs.length ? prod.specs : empty.specs,
          });
        }
      })();
    }
  }, [isNew, productId]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const money = (k: "price" | "cost") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = parseMoney(e.target.value);
    set(k, e.target.value.trim() === "" ? "" : fmtNum(n));
  };

  const save = async () => {
    setError(null);
    if (!form.code.trim() || !form.name.trim()) return setError("Cần nhập mã và tên sản phẩm");
    if (parseMoney(form.price) <= 0) return setError("Cần nhập giá bán");
    setBusy(true);
    const sb = supabaseBrowser();
    try {
      const row = {
        code: form.code.trim(),
        name: form.name.trim(),
        brand: form.brand.trim(),
        category_id: form.category_id ? Number(form.category_id) : null,
        unit: form.unit.trim() || "chiếc",
        price: parseMoney(form.price),
        min_stock: parseInt(form.min_stock, 10) || 0,
        warranty: form.warranty.trim(),
        specs: form.specs.filter((s) => s.k.trim() && s.v.trim()),
        updated_at: new Date().toISOString(),
      };
      let id = productId;
      if (isNew) {
        const { data, error } = await sb
          .from("products")
          .insert({ ...row, stock: Math.max(0, parseInt(form.stock, 10) || 0) })
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
      } else {
        const { error } = await sb.from("products").update(row).eq("id", productId);
        if (error) throw error;
      }
      const { error: ce } = await sb.from("product_costs").upsert({ product_id: id, cost: parseMoney(form.cost) });
      if (ce) throw ce;
      router.replace(`/san-pham/${id}`);
      router.refresh();
    } catch (e) {
      const m = errMsg(e);
      setError(m.includes("duplicate") ? "Mã sản phẩm đã tồn tại" : m);
      setBusy(false);
    }
  };

  const stopSelling = async () => {
    if (!confirm("Ngừng bán sản phẩm này? Sản phẩm sẽ ẩn khỏi danh sách, lịch sử vẫn được giữ.")) return;
    const { error } = await supabaseBrowser().from("products").update({ active: false }).eq("id", productId);
    if (error) return setError(errMsg(error));
    router.replace("/tra-cuu");
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-44 pt-3">
      {error && <Notice kind="error">{error}</Notice>}
      <Card className="flex flex-col gap-3.5">
        <Field label="Tên sản phẩm *">
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="VD: Nồi cơm điện 1.8L" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mã / mã vạch *">
            <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="NC018" />
          </Field>
          <Field label="Thương hiệu">
            <Input value={form.brand} onChange={(e) => set("brand", e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Danh mục">
            <Select value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
              <option value="">— Chọn —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Đơn vị">
            <Input value={form.unit} onChange={(e) => set("unit", e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giá bán (đ) *">
            <Input inputMode="numeric" value={form.price} onChange={money("price")} placeholder="0" />
          </Field>
          <Field label="Giá nhập (đ)" hint="Chỉ chủ thấy">
            <Input inputMode="numeric" value={form.cost} onChange={money("cost")} placeholder="0" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {isNew ? (
            <Field label="Tồn ban đầu">
              <Input inputMode="numeric" value={form.stock} onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} />
            </Field>
          ) : (
            <Field label="Tồn hiện tại" hint="Đổi qua Nhập hàng hoặc Kiểm kho">
              <Input value={form.stock} disabled />
            </Field>
          )}
          <Field label="Báo sắp hết khi còn">
            <Input inputMode="numeric" value={form.min_stock} onChange={(e) => set("min_stock", e.target.value.replace(/\D/g, ""))} />
          </Field>
        </div>
        <Field label="Bảo hành">
          <Input value={form.warranty} onChange={(e) => set("warranty", e.target.value)} />
        </Field>
      </Card>

      <Card className="flex flex-col gap-2.5">
        <h3 className="text-base font-bold">Thông số (để tư vấn khách)</h3>
        {form.specs.map((s, i) => (
          <div key={i} className="flex gap-2">
            <Input
              aria-label="Tên thông số"
              className="w-[40%]"
              value={s.k}
              onChange={(e) => set("specs", form.specs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}
              placeholder="Tên"
            />
            <Input
              aria-label="Giá trị"
              className="flex-1"
              value={s.v}
              onChange={(e) => set("specs", form.specs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))}
              placeholder="Giá trị"
            />
            <button
              type="button"
              aria-label="Xoá thông số"
              onClick={() => set("specs", form.specs.filter((_, j) => j !== i))}
              className="flex h-12 w-10 shrink-0 items-center justify-center text-muted"
            >
              <IconX />
            </button>
          </div>
        ))}
        <Button variant="dashed" onClick={() => set("specs", [...form.specs, { k: "", v: "" }])}>
          + Thêm thông số
        </Button>
      </Card>

      {!isNew && (
        <Button variant="danger" onClick={stopSelling}>
          Ngừng bán sản phẩm này
        </Button>
      )}

      <ActionBar>
        <Button className="w-full" onClick={save} disabled={busy}>
          {busy ? "Đang lưu…" : isNew ? "Tạo sản phẩm" : "Lưu thay đổi"}
        </Button>
      </ActionBar>
    </main>
  );
}
