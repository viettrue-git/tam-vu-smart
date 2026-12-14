import type { SupabaseClient } from "@supabase/supabase-js";

export const PRODUCT_IMAGE_BUCKET = "product-images";

/**
 * Thu nhỏ và nén ảnh chụp từ điện thoại (thường 3–5 MB) trước khi tải lên:
 * cạnh dài tối đa `max` px, JPEG chất lượng 0.82 → thường 80–200 KB.
 * Xoay đúng chiều theo EXIF (ảnh chụp dọc không bị nằm ngang).
 */
export async function compressImage(file: File, max = 1000): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("File không phải là ảnh");
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Không đọc được ảnh này. Hãy chụp lại hoặc chọn ảnh JPG/PNG khác.");
  }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh");
  ctx.fillStyle = "#fff"; // ảnh PNG trong suốt → nền trắng khi chuyển sang JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
  if (!blob) throw new Error("Không nén được ảnh");
  return blob;
}

/** Tải ảnh lên kho, trả về link công khai. Mỗi lần một tên file mới để trình duyệt không giữ ảnh cũ trong bộ nhớ đệm. */
export async function uploadProductImage(sb: SupabaseClient, productId: number, blob: Blob): Promise<string> {
  const path = `${productId}/${Date.now()}.jpg`;
  const { error } = await sb.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) {
    if (/bucket not found/i.test(error.message))
      throw new Error("Chưa có kho ảnh. Chạy supabase/migrations/0004_product_images.sql trong Supabase → SQL Editor.");
    if (/row-level security|unauthorized|403/i.test(error.message)) throw new Error("Chỉ chủ cửa hàng được tải ảnh sản phẩm");
    throw error;
  }
  return sb.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Xoá file ảnh cũ nếu nó nằm trong kho của app (bỏ qua link ảnh ngoài). Lỗi xoá không chặn việc lưu sản phẩm. */
export async function removeProductImage(sb: SupabaseClient, url: string | null | undefined) {
  if (!url) return;
  const marker = `/object/public/${PRODUCT_IMAGE_BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return;
  const path = decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
  await sb.storage.from(PRODUCT_IMAGE_BUCKET).remove([path]);
}
