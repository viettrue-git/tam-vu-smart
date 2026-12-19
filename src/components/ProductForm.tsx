"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtNum, parseMoney } from "@/lib/format";
import { compressImage, removeProductImage, uploadProductImage } from "@/lib/productImage";
import type { Category, Product, Spec } from "@/lib/types";
import { ActionBar, Button, Card, Field, Input, Notice, Select } from "./ui";
import { IconCamera, IconImage, IconPot, IconX } from "./icons";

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
  online_visible: boolean;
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
  online_visible: true,
  specs: [{ k: "Dung tích", v: "" }, { k: "Công suất", v: "" }, { k: "Xuất xứ", v: "" }],
};

export function ProductForm({ productId }: { productId?: number }) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(empty);
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = productId == null;

  // Ảnh: savedUrl = ảnh đang lưu trong DB; pending = ảnh mới đã nén, chờ tải lên khi bấm Lưu.
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [pending, setPending] = useState<{ blob: Blob; preview: string } | null>(null);
  const [removeImg, setRemoveImg] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (pending) URL.revokeObjectURL(pending.preview);
  }, [pending]);

  const pickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng một ảnh
    if (!file) return;
    setError(null);
    setImgBusy(true);
    try {
      const blob = await compressImage(file);
      setPending({ blob, preview: URL.createObjectURL(blob) });
      setRemoveImg(false);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setImgBusy(false);
    }
  };

  const clearImage = () => {
    setPending(null);
    setRemoveImg(true);
  };

  const shownImage = pending?.preview ?? (removeImg ? null : savedUrl);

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
            online_visible: prod.online_visible ?? true,
            specs: prod.specs.length ? prod.specs : empty.specs,
          });
          setSavedUrl(prod.image_url);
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
        online_visible: form.online_visible,
        specs: form.specs.filter((s) => s.k.trim() && s.v.trim()),
        updated_at: new Date().toISOString(),
      };
      let id = productId;
      const saveRow = async (r: typeof row | Omit<typeof row, "online_visible">) => {
        if (isNew) {
          const { data, error } = await sb
            .from("products")
            .insert({ ...r, stock: Math.max(0, parseInt(form.stock, 10) || 0) })
            .select("id")
            .single();
          if (error) throw error;
          return data.id as number;
        }
        const { error } = await sb.from("products").update(r).eq("id", productId);
        if (error) throw error;
        return productId!;
      };
      try {
        id = await saveRow(row);
      } catch (e) {
        // Chưa chạy migration 0006 thì cột online_visible chưa có: lưu phần còn lại.
        if (!errMsg(e).includes("online_visible")) throw e;
        const rest: Partial<typeof row> = { ...row };
        delete rest.online_visible;
        id = await saveRow(rest as Omit<typeof row, "online_visible">);
      }
      const { error: ce } = await sb.from("product_costs").upsert({ product_id: id, cost: parseMoney(form.cost) });
      if (ce) throw ce;

      // Ảnh lưu sau cùng: sản phẩm đã có id. Lỗi ảnh không làm mất phần thông tin vừa lưu.
      if (pending || (removeImg && savedUrl)) {
        try {
          const newUrl = pending ? await uploadProductImage(sb, id!, pending.blob) : null;
          const { error: ie } = await sb.from("products").update({ image_url: newUrl }).eq("id", id);
          if (ie) throw ie;
          await removeProductImage(sb, savedUrl).catch(() => {});
        } catch (imgErr) {
          alert(`Đã lưu sản phẩm, nhưng chưa lưu được ảnh: ${errMsg(imgErr)}`);
          router.replace(`/san-pham/${id}/sua`);
          return;
        }
      }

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

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Ảnh sản phẩm</h3>
          {shownImage && (
            <button type="button" onClick={clearImage} className="min-h-9 text-sm font-semibold text-danger">
              Xoá ảnh
            </button>
          )}
        </div>
        <div className="flex h-44 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft text-accent">
          {imgBusy ? (
            <span className="text-sm font-semibold">Đang xử lý ảnh…</span>
          ) : shownImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shownImage} alt="Ảnh sản phẩm" className="h-full w-full object-cover" />
          ) : (
            <IconPot size={64} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={() => cameraRef.current?.click()} disabled={imgBusy}>
            <IconCamera size={20} /> Chụp ảnh
          </Button>
          <Button variant="ghost" onClick={() => libraryRef.current?.click()} disabled={imgBusy}>
            <IconImage size={20} /> Chọn ảnh
          </Button>
        </div>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickImage} />
        <input ref={libraryRef} type="file" accept="image/*" hidden onChange={pickImage} />
        {pending && <span className="text-xs text-muted">Ảnh mới sẽ được tải lên khi bấm lưu.</span>}
      </Card>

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
        <label className="flex items-center justify-between gap-3 rounded-xl bg-bg p-3">
          <span className="flex flex-col">
            <span className="text-[15px] font-bold">Hiển thị trên cửa hàng online</span>
            <span className="text-[13px] text-muted">Khách vãng lai xem được món này ở trang /cua-hang</span>
          </span>
          <input
            type="checkbox"
            checked={form.online_visible}
            onChange={(e) => set("online_visible", e.target.checked)}
            className="h-7 w-7 shrink-0 accent-[#0277bd]"
            aria-label="Hiển thị trên cửa hàng online"
          />
        </label>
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
