"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, fmtMoney, fmtNum } from "@/lib/format";
import { bankName, vietQrPayload } from "@/lib/vietqr";
import type { Receipt } from "@/lib/types";

export default function HoaDonPage() {
  return (
    <Suspense>
      <ReceiptView />
    </Suspense>
  );
}

const fmtFull = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const fmtIsoDate = (d: string) => d.split("-").reverse().join("/");

function ReceiptView() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const [r, setR] = useState<Receipt | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const printed = useRef(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabaseBrowser().rpc("sale_receipt", { p_sale_id: Number(id) });
      if (error) return setError(errMsg(error));
      const rec = data as Receipt;
      const st = rec.store;
      // Mã QR chỉ in cho đơn chuyển khoản còn hiệu lực, khi đã khai báo tài khoản.
      if (rec.status === "done" && rec.payment_method === "transfer" && st?.bank_bin && st.bank_account) {
        const payload = vietQrPayload({ bin: st.bank_bin, account: st.bank_account, amount: rec.total, info: `DH${rec.id}` });
        setQrSvg(await QRCode.toString(payload, { type: "svg", margin: 0, errorCorrectionLevel: "M" }));
      }
      setR(rec);
    })();
  }, [id]);

  const print = useCallback(async () => {
    await document.fonts.ready;
    window.print();
  }, []);

  // Mở từ màn bán hàng / lịch sử với ?print=1: tự mở hộp thoại in một lần.
  useEffect(() => {
    if (!r || printed.current || params.get("print") !== "1") return;
    printed.current = true;
    print();
  }, [r, params, print]);

  const done = () => (window.history.length > 1 ? router.back() : router.push("/ban-hang"));

  const paper = r?.store?.paper === "80" ? 80 : 58;
  const store = r?.store;

  return (
    <div className="min-h-dvh bg-bg print:bg-white">
      <style>{`
        @page { size: ${paper}mm auto; margin: 0; }
        @media print { html, body { background: #fff !important; } }
      `}</style>

      <div className="sticky top-0 z-10 mx-auto flex max-w-md gap-2 border-b border-line bg-surface p-3 print:hidden">
        <button type="button" onClick={done} className="h-12 flex-1 rounded-[14px] border border-line-strong bg-surface font-semibold text-text-2">
          Xong
        </button>
        <button
          type="button"
          onClick={print}
          disabled={!r}
          className="h-12 flex-[2] rounded-[14px] bg-sky font-bold text-sky-ink disabled:opacity-50"
        >
          In hóa đơn
        </button>
      </div>

      {error && <p className="mx-auto max-w-md p-4 font-semibold text-danger print:hidden">{error}</p>}
      {!r && !error && <p className="py-10 text-center text-sm text-muted print:hidden">Đang tải…</p>}

      {r && (
        <div className="flex justify-center py-4 print:block print:py-0">
          <article
            className="bg-white text-black shadow-sm print:shadow-none"
            style={{
              width: `${paper}mm`,
              padding: paper === 58 ? "3mm 5mm 8mm" : "4mm 4mm 10mm",
              fontSize: paper === 58 ? "11px" : "12.5px",
              lineHeight: 1.35,
            }}
          >
            <header className="text-center">
              <h1 className="text-[1.45em] font-extrabold uppercase leading-tight">{store?.name || "Hóa đơn"}</h1>
              {store?.address && <p>{store.address}</p>}
              {store?.phone && <p>ĐT: {store.phone}</p>}
              <p className="mt-2 text-[1.2em] font-extrabold">PHIẾU BÁN HÀNG</p>
              <p>Số: #{r.id}</p>
            </header>

            {r.status === "cancelled" && (
              <p className="my-2 border-2 border-black py-1 text-center text-[1.3em] font-extrabold">ĐƠN ĐÃ HUỶ</p>
            )}

            <section className="mt-2">
              <Row k="Ngày" v={r.source === "daybook" ? `${fmtIsoDate(r.sale_date)} (sổ)` : fmtFull(r.created_at)} />
              {r.seller && <Row k="NV bán" v={r.seller} />}
              {r.customer && <Row k="Khách" v={r.customer} />}
            </section>

            <Divider />
            <ul className="flex flex-col gap-1.5">
              {r.items.map((it, i) => (
                <li key={i}>
                  <p className="font-semibold">{it.name}</p>
                  <div className="flex justify-between gap-2">
                    <span>
                      {it.qty} {it.unit} × {fmtNum(it.unit_price)}
                    </span>
                    <span className="font-semibold">{fmtNum(it.qty * it.unit_price)}</span>
                  </div>
                  {it.warranty && <p className="text-[0.9em]">Bảo hành: {it.warranty}</p>}
                </li>
              ))}
            </ul>
            <Divider />

            <div className="flex items-baseline justify-between">
              <span className="font-bold">TỔNG CỘNG</span>
              <span className="text-[1.4em] font-extrabold">{fmtMoney(r.total)}</span>
            </div>
            <Row k="Thanh toán" v={r.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"} />
            {r.note && <Row k="Ghi chú" v={r.note} />}

            {qrSvg && store && (
              <section className="mt-3 flex flex-col items-center gap-1 text-center">
                <p className="font-bold">Quét mã để chuyển khoản</p>
                <div
                  aria-label="Mã VietQR chuyển khoản"
                  style={{ width: paper === 58 ? "34mm" : "44mm" }}
                  className="[&>svg]:h-auto [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <p className="font-semibold">{bankName(store.bank_bin)}</p>
                <p>STK: {store.bank_account}</p>
                {store.bank_account_name && <p className="uppercase">{store.bank_account_name}</p>}
                <p>Nội dung: DH{r.id}</p>
              </section>
            )}

            {store?.footer && (
              <>
                <Divider />
                <p className="text-center italic">{store.footer}</p>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span>{k}:</span>
      <span className="text-right font-semibold">{v}</span>
    </div>
  );
}

function Divider() {
  return <hr className="my-2 border-0 border-t border-dashed border-black" />;
}
