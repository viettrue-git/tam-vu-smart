"use client";

import { useEffect, useRef, useState } from "react";
import { IconBarcode, IconX } from "./icons";

type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => Detector;
  }
}

/** Quét mã vạch bằng camera điện thoại (Chrome Android hỗ trợ sẵn). */
export function ScanButton({ onResult }: { onResult: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;

    (async () => {
      if (!window.BarcodeDetector) {
        setError("Trình duyệt này chưa hỗ trợ quét mã. Hãy dùng Chrome trên Android, hoặc gõ mã vào ô tìm kiếm.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "qr_code"] });
        timer = setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              onResult(codes[0].rawValue);
              setOpen(false);
            }
          } catch {
            /* khung hình chưa sẵn sàng */
          }
        }, 300);
      } catch {
        setError("Không mở được camera. Hãy cho phép ứng dụng dùng camera.");
      }
    })();

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, onResult]);

  return (
    <>
      <button
        type="button"
        aria-label="Quét mã vạch"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-sky text-sky-ink"
      >
        <IconBarcode />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" role="dialog" aria-label="Quét mã vạch">
          <div className="flex items-center justify-between text-white">
            <span className="text-lg font-bold">Đưa mã vạch vào khung</span>
            <button type="button" aria-label="Đóng" onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center">
              <IconX size={24} />
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center">
            {error ? (
              <p className="rounded-2xl bg-white p-4 text-center text-text">{error}</p>
            ) : (
              <video ref={videoRef} playsInline muted className="w-full rounded-2xl" />
            )}
          </div>
        </div>
      )}
    </>
  );
}
