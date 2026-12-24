"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtDateTime, fmtMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useProfile } from "@/components/ProfileProvider";
import { ActionBar, Card, LinkButton, Loading, Notice, PageHeader, StockBadge } from "@/components/ui";
import { IconPot } from "@/components/icons";

type Move = { happened_at: string; kind: string; label: string; qty: number };

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isOwner } = useProfile();
  const [product, setProduct] = useState<Product | null>(null);
  const [moves, setMoves] = useState<Move[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sb = supabaseBrowser();
    (async () => {
      try {
        const { data, error } = await sb.from("products").select("*, categories(name)").eq("id", id).single();
        if (error) throw error;
        setProduct(data as Product);
        const { data: h, error: he } = await sb.rpc("product_history", { p_product_id: Number(id), p_limit: 20 });
        if (he) throw he;
        setMoves(h as Move[]);
      } catch (e) {
        setError(errMsg(e));
      }
    })();
  }, [id, isOwner]);

  const p = product;

  return (
    <>
      <PageHeader
        title="Chi tiết sản phẩm"
        back="/tra-cuu"
        right={
          isOwner && p ? (
            <Link href={`/san-pham/${p.id}/sua`} className="flex h-10 items-center rounded-[10px] border border-line-strong px-3 text-sm font-semibold text-text-2">
              Sửa
            </Link>
          ) : null
        }
      />
      {error && <div className="p-4"><Notice kind="error">{error}</Notice></div>}
      {!p && !error && <Loading />}
      {p && (
        <main className="flex flex-col gap-3 pb-24">
          <section className="flex flex-col gap-3.5 bg-surface p-4">
            <div className="flex h-44 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft text-accent">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
              ) : (
                <IconPot size={72} />
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] text-muted">
                {[p.brand, `Mã ${p.code}`, p.categories?.name].filter(Boolean).join(" · ")}
              </span>
              <h2 className="text-[22px] font-bold leading-snug">{p.name}</h2>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-3xl font-extrabold text-accent">{fmtMoney(p.price)}</span>
                <StockBadge product={p} long />
              </div>
            </div>
          </section>

          <Card className="mx-4">
            <h3 className="mb-1.5 text-base font-bold">Lịch sử {isOwner ? "nhập / bán" : "bán"}</h3>
            {moves.length === 0 && <p className="py-2 text-sm text-muted">Chưa có giao dịch.</p>}
            {moves.map((m, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-chip py-2.5 last:border-0">
                <span className="w-24 text-[13px] text-muted">{fmtDateTime(m.happened_at)}</span>
                <span className="flex-1 text-[15px]">{m.label}</span>
                <span className={m.qty >= 0 ? "font-bold text-accent-dark" : "font-bold text-danger"}>
                  {m.qty > 0 ? `+${m.qty}` : `−${Math.abs(m.qty)}`}
                </span>
              </div>
            ))}
          </Card>

          <ActionBar>
            <LinkButton href={`/ban-hang?add=${p.id}`} className="w-full">
              Bán ngay
            </LinkButton>
          </ActionBar>
        </main>
      )}
    </>
  );
}
