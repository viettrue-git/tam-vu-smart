import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tâm Vũ Smart",
    short_name: "Tâm Vũ",
    description: "Quản lý bán hàng đồ gia dụng",
    // Mở từ biểu tượng app cũng qua trang gốc để chọn trang đầu theo vai trò.
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F6F8",
    theme_color: "#B3E5FC",
    lang: "vi",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
