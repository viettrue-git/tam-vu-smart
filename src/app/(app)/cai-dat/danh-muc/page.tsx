"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Button, Card, Input, Notice, OwnerOnly, PageHeader } from "@/components/ui";
import { IconX } from "@/components/icons";

export default function DanhMucPage() {
  return (
    <>
      <PageHeader title="Danh mục sản phẩm" back="/cai-dat" />
      <OwnerOnly>
        <Categories />
      </OwnerOnly>
    </>
  );
}

function Categories() {
  const [list, setList] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("categories").select("*").order("sort");
    setList((data as Category[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    setError(null);
    if (!name.trim()) return;
    const sort = Math.max(0, ...list.filter((c) => c.sort < 99).map((c) => c.sort)) + 1;
    const { error } = await supabaseBrowser().from("categories").insert({ name: name.trim(), sort });
    if (error) return setError(error.message.includes("duplicate") ? "Danh mục đã tồn tại" : errMsg(error));
    setName("");
    load();
  };

  const remove = async (c: Category) => {
    if (!confirm(`Xoá danh mục "${c.name}"? Các sản phẩm thuộc danh mục này sẽ thành "chưa phân loại".`)) return;
    const { error } = await supabaseBrowser().from("categories").delete().eq("id", c.id);
    if (error) return setError(errMsg(error));
    load();
  };

  return (
    <main className="flex flex-col gap-3 px-4 pb-6 pt-3">
      {error && <Notice kind="error">{error}</Notice>}
      <Card className="flex flex-col p-0">
        {list.map((c) => (
          <div key={c.id} className="flex min-h-12 items-center justify-between border-b border-chip px-3.5 last:border-0">
            <span className="text-[15px]">{c.name}</span>
            <button type="button" aria-label={`Xoá ${c.name}`} onClick={() => remove(c)} className="flex h-11 w-11 items-center justify-center text-muted">
              <IconX />
            </button>
          </div>
        ))}
      </Card>
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên danh mục mới" className="flex-1" aria-label="Tên danh mục mới" />
        <Button onClick={add}>Thêm</Button>
      </div>
    </main>
  );
}
