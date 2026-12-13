"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";
import { errMsg } from "./format";
import type { Category, Product } from "./types";
import { useProfile } from "@/components/ProfileProvider";

/** Tải toàn bộ sản phẩm đang bán (cửa hàng nhỏ: vài trăm mặt hàng, lọc ngay trên máy cho nhanh). */
export function useCatalog() {
  const { isOwner } = useProfile();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes, costRes] = await Promise.all([
        sb.from("products").select("*, categories(name)").eq("active", true).order("name"),
        sb.from("categories").select("*").order("sort"),
        isOwner ? sb.from("product_costs").select("product_id, cost") : Promise.resolve({ data: [], error: null }),
      ]);
      if (prodRes.error) throw prodRes.error;
      if (catRes.error) throw catRes.error;
      if (costRes.error) throw costRes.error;
      const costs = new Map<number, number>((costRes.data ?? []).map((c: { product_id: number; cost: number }) => [c.product_id, c.cost]));
      setProducts(
        (prodRes.data as Product[]).map((p) => ({ ...p, cost: isOwner ? costs.get(p.id) ?? 0 : undefined }))
      );
      setCategories(catRes.data as Category[]);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    load();
  }, [load]);

  return { products, categories, loading, error, reload: load };
}
